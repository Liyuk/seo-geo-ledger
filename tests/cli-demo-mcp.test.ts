import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { handleMcpRequest } from '../src/cli/mcp.ts';
import { buildSyntheticDemoDataset } from '../src/demo/synthetic-dataset.ts';

const execFileAsync = promisify(execFile);

test('Deterministic liyuk.com snapshot dataset matches structural counts and catches 3 regression fixtures', async () => {
  const d1 = await buildSyntheticDemoDataset();
  const d2 = await buildSyntheticDemoDataset();

  assert.equal(d1.seed, 20261214);
  assert.equal(d1.domain, 'https://liyuk.com');
  assert.equal(d1.contractReport.checkedPages, 48);
  assert.equal(d1.realSnapshotMeta?.realUrlCount, 44);
  assert.equal(d1.contractReport.llmsTxtReport.present, true);
  assert.ok(d1.contractReport.llmsTxtReport.totalLinks >= 8);
  assert.equal(d1.ledgerReport.totalQueries, 180);
  assert.equal(d1.geoReport.totalRuns, 36);
  assert.ok(d1.geoReport.metrics.foundInRate.numerator > 0);
  assert.ok(d1.geoReport.conditions.every((c) => c.fanOutQueries.length > 0));
  assert.ok(d1.botLogReport.mismatchCount >= 4);
  assert.ok(d1.migrationReport.cycles.length >= 1);
  assert.ok(d1.siteAuditIssues?.some((i) => i.code === 'HREFLANG_NOT_BIDIRECTIONAL'));
  assert.ok(d1.siteAuditIssues?.some((i) => i.code === 'TITLE_OVER_BUDGET'));
  assert.ok(d1.siteAuditIssues?.some((i) => i.code === 'MIGRATION_REDIRECT_LOOP'));
  assert.equal(d1.experiments.length, 2);
  assert.equal(d1.experiments[0]?.verdict, 'BlockedBySRM');
  assert.equal(d1.experiments[1]?.verdict, 'Adopt');

  // Strict determinism check across two invocations
  assert.deepEqual(d1.geoReport.metrics, d2.geoReport.metrics);
  assert.deepEqual(d1.botLogReport.mismatches, d2.botLogReport.mismatches);
  assert.deepEqual(d1.ledgerReport.flagCounts, d2.ledgerReport.flagCounts);
  assert.equal(d1.experiments[0]?.protocolHash, d2.experiments[0]?.protocolHash);
});

test('CLI binary runs geo eval, geo robots, geo bot-logs, ledger ingest/report, and exp check end-to-end', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'sgl-cli-test-'));
  const bin = path.resolve('bin/seo-geo-ledger.mjs');
  try {
    const robotsPath = path.join(tmp, 'robots.txt');
    await writeFile(robotsPath, 'User-agent: GPTBot\nDisallow: /\nUser-agent: OAI-SearchBot\nAllow: /\n');

    const logsPath = path.join(tmp, 'access.jsonl');
    await writeFile(
      logsPath,
      [
        JSON.stringify({ timestamp: '2026-12-14T00:00:00Z', userAgent: 'GPTBot/1.2', path: '/docs/rate/', status: 200 }),
        JSON.stringify({ timestamp: '2026-12-14T00:01:00Z', userAgent: 'OAI-SearchBot/1.0', path: '/docs/rate/', status: 403 }),
      ].join('\n'),
    );

    const { stdout: botLogOut } = await execFileAsync('node', [
      bin,
      'geo',
      'bot-logs',
      '--robots',
      robotsPath,
      '--logs',
      logsPath,
      '--json',
    ]);
    const botLogParsed = JSON.parse(botLogOut) as {
      disallowedServed200Count: number;
      allowedWafBlockedCount: number;
    };
    assert.equal(botLogParsed.disallowedServed200Count, 1);
    assert.equal(botLogParsed.allowedWafBlockedCount, 1);

    await assert.rejects(
      () =>
        execFileAsync('node', [
          bin,
          'geo',
          'bot-logs',
          '--robots',
          robotsPath,
          '--logs',
          logsPath,
          '--fail-on-mismatch',
        ]),
      (err: unknown) => (err as { code?: number }).code === 1,
    );

    const answersPath = path.join(tmp, 'answers.json');
    await writeFile(
      answersPath,
      JSON.stringify([
        {
          prompt_id: 'Q1',
          prompt_text: 'Rate limit retry?',
          query_set_version: 'v1',
          engine: 'ChatGPT Search',
          model_version: 'gpt-5',
          locale: 'en',
          region: 'US',
          run_idx: 1,
          run_at: '2026-12-12T10:00:00Z',
          target_url: '/docs/rate/',
          page_version_sha: 'sha1',
          brand_mentioned: true,
          citation_url: 'https://example.com/docs/rate/',
          expected_claim: 'Retry-After header',
          answer_excerpt: 'Inspect Retry-After header.',
          claim_verdict: 'ClaimSupported',
        },
      ]),
    );

    const { stdout: robotsOut } = await execFileAsync('node', [bin, 'geo', 'robots', '--robots', robotsPath, '--json']);
    const robotsParsed = JSON.parse(robotsOut) as { userAgent: string; allowed: boolean }[];
    assert.equal(robotsParsed.find((r) => r.userAgent === 'GPTBot')?.allowed, false);

    const { stdout: evalOut } = await execFileAsync('node', [
      bin,
      'geo',
      'eval',
      '--answers',
      answersPath,
      '--robots',
      robotsPath,
      '--json',
    ]);
    const evalParsed = JSON.parse(evalOut) as { compositeScoreDisabled: boolean; checkedRuns: number };
    assert.equal(evalParsed.compositeScoreDisabled, true);
    assert.equal(evalParsed.checkedRuns, 1);

    // Ledger ingest + report CLI
    const csvPath = path.join(tmp, 'gsc.csv');
    await writeFile(csvPath, 'Query,Page,Clicks,Impressions,Position\n"rate limit",/docs/rate/,5,100,10\n');
    const ledgerDir = path.join(tmp, 'ledger-store');
    await execFileAsync('node', [bin, 'ledger', 'ingest', '--csv', csvPath, '--dir', ledgerDir, '--date', '2026-12-10']);

    const outMd = path.join(tmp, 'weekly.md');
    await execFileAsync('node', [bin, 'ledger', 'report', '--dir', ledgerDir, '--out', outMd]);
    const mdText = await readFile(outMd, 'utf8');
    assert.match(mdText, /SEO & GenAI Opportunity Ledger Report/);
    assert.match(mdText, /rate limit/);

    // exp check CLI blocks SRM failure with exit code 2
    const specPath = path.join(tmp, 'spec.json');
    const obsPath = path.join(tmp, 'obs.json');
    await writeFile(
      specPath,
      JSON.stringify({
        experimentId: 'EXP-CLI-SRM',
        title: 'CLI SRM Test',
        hypothesis: 'Test',
        unit: 'page',
        splitKey: 'hash',
        expectedAllocationRatio: 0.5,
        primaryMetric: 'clicks',
        guardrails: [],
        preCovariateMetric: 'pre',
        minWindowDays: 14,
        minPostIndexDays: 7,
        minVersionConsistency: 0.9,
        srmAlpha: 0.001,
        stopRules: 'SRM',
        rollbackTrigger: 'SRM',
        owner: 'ci',
        deadline: '2026-12-31',
        timestamps: {
          deployed_at: '2026-11-01T00:00:00Z',
          crawled_at: '2026-11-02T00:00:00Z',
          indexed_at: '2026-11-05T00:00:00Z',
          observed_at: '2026-11-25T00:00:00Z',
        },
      }),
    );
    await writeFile(
      obsPath,
      JSON.stringify(
        Array.from({ length: 200 }, (_, i) => ({
          unitId: `u-${i}`,
          group: i < 150 ? 'treatment' : 'control',
          preMetric: 5,
          postMetric: 8,
          guardrailValues: {},
          versionMatched: true,
          botFlagged: false,
        })),
      ),
    );
    await assert.rejects(
      () => execFileAsync('node', [bin, 'exp', 'check', '--spec', specPath, '--observations', obsPath, '--json']),
      (err: unknown) => (err as { code?: number }).code === 2,
    );

    const triagePath = path.join(tmp, 'triage.json');
    await writeFile(
      triagePath,
      JSON.stringify({
        incidentId: 'INC-CLI',
        title: 'CLI Triage',
        detectedAt: '2026-12-10T00:00:00Z',
        affectedSampleCount: 2,
        owner: 'sre',
        steps: {
          deployments_config: {
            status: 'checked_unchanged',
            source: 'git',
            checkedAt: '2026-12-10T00:05:00Z',
            summary: 'No deploys',
          },
        },
      }),
    );
    const { stdout: triageOut } = await execFileAsync('node', [
      bin,
      'exp',
      'triage',
      '--packet',
      triagePath,
      '--json',
    ]);
    const triageParsed = JSON.parse(triageOut) as { negativeEvidenceCount: number };
    assert.equal(triageParsed.negativeEvidenceCount, 1);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('Read-only MCP server exposes safe tools and rejects unknown/mutating requests', async () => {
  const init = (await handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'initialize' })) as {
    serverInfo: { name: string; version: string };
  };
  assert.equal(init.serverInfo.name, 'seo-geo-ledger-mcp');
  assert.equal(init.serverInfo.version, '1.3.0');

  const list = (await handleMcpRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' })) as {
    tools: { name: string }[];
  };
  assert.equal(list.tools.length, 6);

  const geoCall = (await handleMcpRequest({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'geo_eval_summary', arguments: {} },
  })) as { content: { text: string }[] };
  const parsed = JSON.parse(geoCall.content[0]!.text) as { compositeScoreDisabled: boolean; totalRuns: number };
  assert.equal(parsed.compositeScoreDisabled, true);
  assert.equal(parsed.totalRuns, 36);

  const botCall = (await handleMcpRequest({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: { name: 'geo_bot_logs_analyze', arguments: {} },
  })) as { content: { text: string }[] };
  const botParsed = JSON.parse(botCall.content[0]!.text) as { mismatchCount: number };
  assert.ok(botParsed.mismatchCount >= 4);

  await assert.rejects(
    () =>
      handleMcpRequest({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: { name: 'publish_content', arguments: {} },
      }),
    /Unknown or non-read-only/,
  );
});
