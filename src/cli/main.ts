import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditMigrationRules,
  auditPages,
  parseMigrationCsv,
  verifyLiveMigrationHops,
} from '../audit/index.ts';
import { buildDashboardHtml } from '../demo/dashboard-html.ts';
import { buildSyntheticDemoDataset } from '../demo/synthetic-dataset.ts';
import {
  buildIncidentTriagePacket,
  evaluateExperimentProtocol,
  type TriagePacketInput,
} from '../experiments/index.ts';
import {
  analyzeBotLogs,
  auditRobotsPolicies,
  evaluateGeoLedger,
  loadOfflineReplayInputs,
  parseAccessLogJsonl,
} from '../geo/index.ts';
import {
  buildLedgerReport,
  extractStaticDocuments,
  ingestGenAiRows,
  ingestWebRows,
  isoWeek,
  loadDeduplicatedWebRows,
  loadGenAiRows,
  parseGenAiAggregateJson,
  parseGscCsv,
  renderWeeklyMarkdownReport,
  rowsFromSearchAnalyticsApi,
  type CandidateGovernanceSpec,
} from '../ledger/index.ts';
import type {
  ContaminationEvent,
  ExperimentObservationRow,
  ExperimentSpec,
  LedgerDocument,
} from '../shared/types.ts';
import { runReadOnlyMcpServer } from './mcp.ts';

function flagValue(args: string[], name: string): string | undefined {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

function hasFlag(args: string[], name: string): boolean {
  return args.includes(`--${name}`);
}

function usage(): string {
  return [
    'seo-geo-ledger v1.2.0 — Evidence-first SEO & GEO engineering toolkit',
    '',
    'Commands:',
    '  audit-pages   --dist <dir> --origin <url> [--migrations <csv>] [--live] [--title-budget 60] [--json]',
    '  ledger ingest (--csv <file> | --api-json <file> | --genai-json <file>) [--dir .seo-geo-ledger] [--date YYYY-MM-DD] [--page URL] [--json]',
    '  ledger report [--dir .seo-geo-ledger] [--dist <dir>] [--origin <url>] [--out <md>] [--json]',
    '  geo eval      --answers <file> [--pages <file>] [--robots <file>] [--min-runs 3] [--json]',
    '  geo robots    --robots <file> [--url /] [--json]',
    '  geo bot-logs  --robots <robots.txt> --logs <access.jsonl> [--fail-on-mismatch] [--json]',
    '  exp check     --spec <file> --observations <file> [--events <file>] [--json]',
    '  exp triage    --packet <file> [--json]',
    '  build-demo    [--out docs] [--json]',
    '  --mcp         Start read-only JSON-RPC MCP server over stdio',
  ].join('\n');
}

async function existsDir(dir: string): Promise<boolean> {
  try {
    return (await stat(dir)).isDirectory();
  } catch {
    return false;
  }
}

export async function runCli(argv: string[]): Promise<number> {
  if (argv.length === 0 || hasFlag(argv, 'help') || argv[0] === '-h') {
    process.stdout.write(`${usage()}\n`);
    return 0;
  }

  if (hasFlag(argv, 'mcp') || argv[0] === 'mcp') {
    await runReadOnlyMcpServer();
    return 0;
  }

  const cmd = argv[0];
  const sub = argv[1];
  const jsonOut = hasFlag(argv, 'json');

  if (cmd === 'audit-pages') {
    const distDir = flagValue(argv, 'dist') ?? 'dist';
    const origin = flagValue(argv, 'origin');
    if (!origin) throw new Error('audit-pages requires --origin <https://example.com>.');
    const titleBudget = Number(flagValue(argv, 'title-budget') ?? 60);
    const report = await auditPages({ distDir, origin, titleBudget });
    const migPath = flagValue(argv, 'migrations');
    let migrationReport = null;
    let liveMigrations = null;
    if (migPath) {
      const rules = parseMigrationCsv(await readFile(migPath, 'utf8'));
      migrationReport = auditMigrationRules(rules, report);
      if (hasFlag(argv, 'live')) {
        liveMigrations = await verifyLiveMigrationHops(rules, origin);
      }
    }
    if (jsonOut) {
      process.stdout.write(
        `${JSON.stringify({ contract: report, migrations: migrationReport, liveMigrations }, null, 2)}\n`,
      );
    } else {
      process.stdout.write(
        `Page Contract: ${report.passCount}/${report.checkedPages} Pass, ${report.failCount} Fail, ${report.sitemapUrls} sitemap URLs (${report.errors.length} error(s)).\n`,
      );
      for (const err of report.errors) {
        process.stderr.write(`  ✘ [${err.code}] ${err.route}: ${err.message}\n`);
      }
      if (migrationReport) {
        process.stdout.write(
          `Migrations: ${migrationReport.passedActions}/${migrationReport.totalOldUrls} clean (${(migrationReport.mappingCoverage * 100).toFixed(1)}% coverage).\n`,
        );
      }
    }
    return report.errors.length > 0 || (migrationReport?.failedActions ?? 0) > 0 ? 1 : 0;
  }

  if (cmd === 'ledger' && sub === 'ingest') {
    const ledgerDir = flagValue(argv, 'dir') ?? '.seo-geo-ledger';
    const allowUnsafePath = hasFlag(argv, 'allow-unsafe-path');
    const csvPath = flagValue(argv, 'csv');
    const apiPath = flagValue(argv, 'api-json');
    const genAiPath = flagValue(argv, 'genai-json');
    const snapshotName = flagValue(argv, 'snapshot');

    if (csvPath) {
      const rows = parseGscCsv(await readFile(csvPath, 'utf8'), {
        date: flagValue(argv, 'date'),
        page: flagValue(argv, 'page'),
      });
      const res = await ingestWebRows(ledgerDir, rows, { snapshotName, allowUnsafePath });
      process.stdout.write(
        jsonOut ? `${JSON.stringify(res, null, 2)}\n` : `Ingested ${res.count} Web GSC rows -> ${res.file}\n`,
      );
      return 0;
    }
    if (apiPath) {
      const raw = JSON.parse(await readFile(apiPath, 'utf8'));
      const rows = Array.isArray(raw) ? raw : rowsFromSearchAnalyticsApi(raw);
      const res = await ingestWebRows(ledgerDir, rows, { snapshotName, allowUnsafePath });
      process.stdout.write(
        jsonOut ? `${JSON.stringify(res, null, 2)}\n` : `Ingested ${res.count} Search Analytics API rows -> ${res.file}\n`,
      );
      return 0;
    }
    if (genAiPath) {
      const rows = parseGenAiAggregateJson(JSON.parse(await readFile(genAiPath, 'utf8')));
      const res = await ingestGenAiRows(ledgerDir, rows, { snapshotName, allowUnsafePath });
      process.stdout.write(
        jsonOut ? `${JSON.stringify(res, null, 2)}\n` : `Ingested ${res.count} segregated GenAI rows -> ${res.file}\n`,
      );
      return 0;
    }
    throw new Error('ledger ingest requires --csv <file>, --api-json <file>, or --genai-json <file>.');
  }

  if (cmd === 'ledger' && sub === 'report') {
    const ledgerDir = flagValue(argv, 'dir') ?? '.seo-geo-ledger';
    const allowUnsafePath = hasFlag(argv, 'allow-unsafe-path');
    const distDir = flagValue(argv, 'dist');
    const origin = flagValue(argv, 'origin') ?? 'https://example.com';
    const docsPath = flagValue(argv, 'docs');
    const govPath = flagValue(argv, 'governance');

    const webRows = await loadDeduplicatedWebRows(ledgerDir, allowUnsafePath);
    const genAiRows = await loadGenAiRows(ledgerDir, allowUnsafePath);
    let documents: LedgerDocument[] = [];
    if (docsPath) {
      documents = JSON.parse(await readFile(docsPath, 'utf8')) as LedgerDocument[];
    } else if (distDir) {
      documents = await extractStaticDocuments(distDir, origin);
    }
    const governanceByQuery = govPath
      ? (JSON.parse(await readFile(govPath, 'utf8')) as Record<string, CandidateGovernanceSpec>)
      : {};

    const report = buildLedgerReport({
      webRows,
      genAiRows,
      documents,
      governanceByQuery,
    });
    const outMd = flagValue(argv, 'out');
    if (outMd) {
      await mkdir(path.dirname(outMd), { recursive: true });
      await writeFile(outMd, renderWeeklyMarkdownReport(report, isoWeek(new Date().toISOString())));
    }
    if (jsonOut) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      process.stdout.write(
        `Ledger Report: ${report.totalQueries} queries, ${report.flagCounts.sprint} sprint, ${report.flagCounts['low-ctr']} low-ctr, ${report.flagCounts.cannibalization} cannibalization, ${report.flagCounts.gap} gaps.\n`,
      );
    }
    return 0;
  }

  if (cmd === 'geo' && sub === 'eval') {
    const answersPath = flagValue(argv, 'answers');
    if (!answersPath) throw new Error('geo eval requires --answers <file>.');
    const loaded = await loadOfflineReplayInputs({
      answersPath,
      pagesPath: flagValue(argv, 'pages'),
      robotsPath: flagValue(argv, 'robots'),
    });
    const minRepeats = Number(flagValue(argv, 'min-runs') ?? 3);
    const report = evaluateGeoLedger(loaded.answers, {
      sourcePages: loaded.sourcePages,
      robotsTxt: loaded.robotsTxt,
      minRepeats,
    });
    if (jsonOut) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      process.stdout.write(
        `GEO Evaluation (${report.overallCoverageVerdict}): Mention=${(report.metrics.mentionRate.rate * 100).toFixed(1)}% (${report.metrics.mentionRate.numerator}/${report.metrics.mentionRate.denominator}), Found-in=${(report.metrics.foundInRate.rate * 100).toFixed(1)}% (${report.metrics.foundInRate.numerator}/${report.metrics.foundInRate.denominator}), Citation=${(report.metrics.citationRate.rate * 100).toFixed(1)}%, ClaimSupport=${(report.metrics.claimSupportRate.rate * 100).toFixed(1)}%, Ghost=${report.metrics.ghostCitationRate.numerator}/${report.metrics.ghostCitationRate.denominator}, Blocked=${report.blockedRuns + report.excludedRuns}.\n`,
      );
    }
    return 0;
  }

  if (cmd === 'geo' && sub === 'robots') {
    const robotsPath = flagValue(argv, 'robots');
    if (!robotsPath) throw new Error('geo robots requires --robots <file>.');
    const robotsTxt = await readFile(robotsPath, 'utf8');
    const urlPath = flagValue(argv, 'url') ?? '/';
    const results = auditRobotsPolicies(robotsTxt, urlPath);
    if (jsonOut) {
      process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
    } else {
      for (const r of results) {
        process.stdout.write(
          `${r.userAgent.padEnd(18)} [${r.category}] -> ${r.coverageState} (${r.matchedRule})\n`,
        );
      }
    }
    return 0;
  }

  if (cmd === 'geo' && sub === 'bot-logs') {
    const robotsPath = flagValue(argv, 'robots');
    const logsPath = flagValue(argv, 'logs');
    if (!robotsPath || !logsPath) {
      throw new Error('geo bot-logs requires --robots <robots.txt> and --logs <access.jsonl>.');
    }
    const robotsTxt = await readFile(robotsPath, 'utf8');
    const logRows = parseAccessLogJsonl(await readFile(logsPath, 'utf8'));
    const report = analyzeBotLogs(robotsTxt, logRows);
    if (jsonOut) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      process.stdout.write(
        `Bot Log Audit: ${report.matchedBotRows}/${report.totalLogRows} AI/search bot hits (${report.alignedCount} aligned, ${report.disallowedServed200Count} disallowed->200, ${report.allowedWafBlockedCount} allowed->403/429).\n`,
      );
      for (const m of report.mismatches) {
        process.stderr.write(`  ! [${m.mismatchType}] ${m.matchedBot} ${m.status} ${m.path} (${m.matchedRule})\n`);
      }
    }
    return hasFlag(argv, 'fail-on-mismatch') && report.mismatchCount > 0 ? 1 : 0;
  }

  if (cmd === 'exp' && sub === 'check') {
    const specPath = flagValue(argv, 'spec');
    const obsPath = flagValue(argv, 'observations');
    if (!specPath || !obsPath) {
      throw new Error('exp check requires --spec <file> and --observations <file>.');
    }
    const spec = JSON.parse(await readFile(specPath, 'utf8')) as ExperimentSpec;
    const observations = JSON.parse(
      await readFile(obsPath, 'utf8'),
    ) as ExperimentObservationRow[];
    const eventsPath = flagValue(argv, 'events');
    const contaminationEvents = eventsPath
      ? (JSON.parse(await readFile(eventsPath, 'utf8')) as ContaminationEvent[])
      : [];
    const result = evaluateExperimentProtocol({
      spec,
      observations,
      contaminationEvents,
    });
    if (jsonOut) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      process.stdout.write(
        `Experiment ${result.experimentId}: SRM=${result.srm.passed ? 'PASS' : 'FAIL'} (p=${result.srm.pValue.toExponential(2)}), Verdict=${result.verdict} — ${result.verdictReason}\n`,
      );
    }
    return result.upliftBlocked ? 2 : 0;
  }

  if (cmd === 'exp' && sub === 'triage') {
    const packetPath = flagValue(argv, 'packet');
    if (!packetPath) throw new Error('exp triage requires --packet <file>.');
    const packetInput = JSON.parse(await readFile(packetPath, 'utf8')) as TriagePacketInput;
    const packet = buildIncidentTriagePacket(packetInput);
    if (jsonOut) {
      process.stdout.write(`${JSON.stringify(packet, null, 2)}\n`);
    } else {
      process.stdout.write(
        `Triage ${packet.incidentId}: ${packet.primaryHypothesis} (negative evidence layers: ${packet.negativeEvidenceCount})\n`,
      );
    }
    return 0;
  }

  if (cmd === 'build-demo') {
    const outDir = path.resolve(flagValue(argv, 'out') ?? 'docs');
    const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
    const webOutDir = path.join(repoRoot, 'dist', 'web');
    if (!(await existsDir(webOutDir))) {
      throw new Error(`Compiled browser assets missing at ${webOutDir}; run "npm run build" first.`);
    }

    const dataset = await buildSyntheticDemoDataset();
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, '.nojekyll'), '');

    const assetsTarget = path.join(outDir, 'assets');
    await rm(assetsTarget, { recursive: true, force: true });
    await cp(webOutDir, assetsTarget, { recursive: true });
    await writeFile(
      path.join(outDir, 'index.html'),
      buildDashboardHtml(dataset, './assets/web/main.js'),
    );

    const summary = {
      outDir,
      seed: dataset.seed,
      pages: dataset.contractReport.checkedPages,
      queries: dataset.ledgerReport.totalQueries,
      geoRuns: dataset.geoReport.totalRuns,
      experiments: dataset.experiments.map((e) => ({
        id: e.experimentId,
        verdict: e.verdict,
        srmPassed: e.srm.passed,
      })),
    };
    process.stdout.write(
      jsonOut
        ? `${JSON.stringify(summary, null, 2)}\n`
        : `Built synthetic demo -> ${path.join(outDir, 'index.html')} (Seed=${dataset.seed}, ${dataset.contractReport.checkedPages} pages, ${dataset.ledgerReport.totalQueries} queries, ${dataset.geoReport.totalRuns} GEO runs, ${dataset.experiments.length} experiments).\n`,
    );
    return 0;
  }

  throw new Error(`Unknown command: ${argv.join(' ')}\n\n${usage()}`);
}
