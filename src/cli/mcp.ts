import { readFile } from 'node:fs/promises';
import readline from 'node:readline';
import { auditPages } from '../audit/index.ts';
import { buildSyntheticDemoDataset } from '../demo/synthetic-dataset.ts';
import { evaluateExperimentProtocol } from '../experiments/index.ts';
import { auditRobotsPolicies, evaluateGeoLedger, loadOfflineReplayInputs } from '../geo/index.ts';
import {
  buildLedgerReport,
  extractStaticDocuments,
  loadDeduplicatedWebRows,
  loadGenAiRows,
} from '../ledger/index.ts';
import type {
  ContaminationEvent,
  ExperimentObservationRow,
  ExperimentSpec,
} from '../shared/types.ts';

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const READ_ONLY_TOOLS = [
  {
    name: 'geo_eval_summary',
    description:
      'Read-only GEO Tri-Label Evidence State Machine evaluation (no composite 0-100 score; preserves Blocked/Unknown states). Uses --answers/--pages/--robots or synthetic Seed=20261214 demo when omitted.',
    inputSchema: {
      type: 'object',
      properties: {
        answersPath: { type: 'string' },
        pagesPath: { type: 'string' },
        robotsPath: { type: 'string' },
      },
    },
  },
  {
    name: 'geo_robots_check',
    description:
      'Read-only RFC 9309 crawler policy check across search, training, and user-triggered AI bots (policy smoke check only).',
    inputSchema: {
      type: 'object',
      properties: {
        robotsPath: { type: 'string' },
        urlPath: { type: 'string' },
      },
      required: ['robotsPath'],
    },
  },
  {
    name: 'audit_pages_summary',
    description:
      'Read-only Dual-Phase Page Contract summary on a static build directory (canonical, bidirectional hreflang, JSON-LD, 60-col seoTitle, noindex/sitemap).',
    inputSchema: {
      type: 'object',
      properties: {
        distDir: { type: 'string' },
        origin: { type: 'string' },
      },
      required: ['distDir', 'origin'],
    },
  },
  {
    name: 'ledger_opportunity_summary',
    description:
      'Read-only local GSC & GenAI opportunity summary (Sprint, Low-CTR, Cannibalization, Gaps, 3-Question Answerability Gate). Never edits content.',
    inputSchema: {
      type: 'object',
      properties: {
        ledgerDir: { type: 'string' },
        distDir: { type: 'string' },
        origin: { type: 'string' },
      },
    },
  },
  {
    name: 'experiment_gate_check',
    description:
      'Read-only Frozen-Timeline SEO experiment evaluator running SHA-256 freeze, SRM chi-square, crawl-lag, and CUPED checks.',
    inputSchema: {
      type: 'object',
      properties: {
        specPath: { type: 'string' },
        observationsPath: { type: 'string' },
        eventsPath: { type: 'string' },
      },
    },
  },
] as const;

export async function handleMcpRequest(req: JsonRpcRequest): Promise<unknown> {
  if (req.method === 'initialize') {
    return {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: {
        name: 'seo-geo-ledger-mcp',
        version: '1.0.0',
      },
    };
  }

  if (req.method === 'tools/list') {
    return { tools: READ_ONLY_TOOLS };
  }

  if (req.method === 'tools/call') {
    const params = req.params ?? {};
    const toolName = String(params.name ?? '');
    const args = (params.arguments ?? {}) as Record<string, string | undefined>;

    let payload: unknown;
    if (toolName === 'geo_eval_summary') {
      if (args.answersPath) {
        const loaded = await loadOfflineReplayInputs({
          answersPath: args.answersPath,
          pagesPath: args.pagesPath,
          robotsPath: args.robotsPath,
        });
        payload = evaluateGeoLedger(loaded.answers, {
          sourcePages: loaded.sourcePages,
          robotsTxt: loaded.robotsTxt,
        });
      } else {
        payload = (await buildSyntheticDemoDataset()).geoReport;
      }
    } else if (toolName === 'geo_robots_check') {
      const robotsTxt = await readFile(String(args.robotsPath), 'utf8');
      payload = auditRobotsPolicies(robotsTxt, args.urlPath ?? '/');
    } else if (toolName === 'audit_pages_summary') {
      payload = await auditPages({
        distDir: String(args.distDir),
        origin: String(args.origin),
      });
    } else if (toolName === 'ledger_opportunity_summary') {
      if (args.ledgerDir) {
        const webRows = await loadDeduplicatedWebRows(args.ledgerDir);
        const genAiRows = await loadGenAiRows(args.ledgerDir);
        const documents =
          args.distDir && args.origin
            ? await extractStaticDocuments(args.distDir, args.origin)
            : [];
        payload = buildLedgerReport({ webRows, genAiRows, documents });
      } else {
        payload = (await buildSyntheticDemoDataset()).ledgerReport;
      }
    } else if (toolName === 'experiment_gate_check') {
      if (args.specPath && args.observationsPath) {
        const spec = JSON.parse(await readFile(args.specPath, 'utf8')) as ExperimentSpec;
        const observations = JSON.parse(
          await readFile(args.observationsPath, 'utf8'),
        ) as ExperimentObservationRow[];
        const events = args.eventsPath
          ? (JSON.parse(await readFile(args.eventsPath, 'utf8')) as ContaminationEvent[])
          : [];
        payload = evaluateExperimentProtocol({
          spec,
          observations,
          contaminationEvents: events,
        });
      } else {
        payload = (await buildSyntheticDemoDataset()).experiments;
      }
    } else {
      throw new Error(`Unknown or non-read-only tool requested: ${toolName}`);
    }

    return {
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      isError: false,
    };
  }

  return {};
}

export async function runReadOnlyMcpServer(): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let req: JsonRpcRequest | null = null;
    try {
      req = JSON.parse(trimmed) as JsonRpcRequest;
      if (req.method === 'notifications/initialized') continue;
      const result = await handleMcpRequest(req);
      if (req.id !== undefined) {
        process.stdout.write(
          `${JSON.stringify({ jsonrpc: '2.0', id: req.id, result })}\n`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (req?.id !== undefined) {
        process.stdout.write(
          `${JSON.stringify({
            jsonrpc: '2.0',
            id: req.id,
            error: { code: -32000, message: msg },
          })}\n`,
        );
      }
    }
  }
}
