import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { GenAiAggregateRow, GscRow } from '../shared/types.ts';

const FORBIDDEN_LEDGER_SEGMENTS = new Set([
  'dist',
  'public',
  'docs',
  'build',
  'out',
  'content',
]);

export function assertSafeLedgerDir(ledgerDir: string, allowUnsafe = false): void {
  if (allowUnsafe) return;
  const resolved = path.resolve(ledgerDir);
  const parts = resolved.split(path.sep).map((p) => p.toLowerCase());
  for (const seg of parts) {
    if (FORBIDDEN_LEDGER_SEGMENTS.has(seg)) {
      throw new Error(
        `Privacy boundary error: ledger directory "${ledgerDir}" intersects public/build path segment "${seg}". Store GSC/GenAI ledgers in a git-ignored directory such as ".seo-geo-ledger" (or pass --allow-unsafe-path only for testing).`,
      );
    }
  }
}

export async function ingestWebRows(
  ledgerDir: string,
  rows: GscRow[],
  options: { snapshotName?: string; allowUnsafePath?: boolean } = {},
): Promise<{ file: string; count: number }> {
  assertSafeLedgerDir(ledgerDir, options.allowUnsafePath);
  const gscDir = path.join(ledgerDir, 'gsc');
  await mkdir(gscDir, { recursive: true });
  const stamp =
    options.snapshotName ??
    `${new Date().toISOString().replace(/[:.]/gu, '-')}.jsonl`;
  const target = path.join(gscDir, stamp.endsWith('.jsonl') ? stamp : `${stamp}.jsonl`);
  const payload = rows
    .map((r) => JSON.stringify({ ...r, searchType: 'web' }))
    .join('\n');
  await writeFile(target, payload ? `${payload}\n` : '');
  return { file: target, count: rows.length };
}

export async function loadDeduplicatedWebRows(
  ledgerDir: string,
  allowUnsafePath = false,
): Promise<GscRow[]> {
  assertSafeLedgerDir(ledgerDir, allowUnsafePath);
  const gscDir = path.join(ledgerDir, 'gsc');
  let entries: string[];
  try {
    entries = (await readdir(gscDir)).filter((name) => name.endsWith('.jsonl')).sort();
  } catch {
    return [];
  }
  const map = new Map<string, GscRow>();
  for (const file of entries) {
    const raw = await readFile(path.join(gscDir, file), 'utf8');
    for (const line of raw.split(/\r?\n/u)) {
      if (!line.trim()) continue;
      const row = JSON.parse(line) as GscRow;
      map.set(`${row.date}|${row.page}|${row.query}`, row);
    }
  }
  return [...map.values()];
}

export async function ingestGenAiRows(
  ledgerDir: string,
  rows: GenAiAggregateRow[],
  options: { snapshotName?: string; allowUnsafePath?: boolean } = {},
): Promise<{ file: string; count: number }> {
  assertSafeLedgerDir(ledgerDir, options.allowUnsafePath);
  const genDir = path.join(ledgerDir, 'genai');
  await mkdir(genDir, { recursive: true });
  const stamp =
    options.snapshotName ??
    `genai-${new Date().toISOString().replace(/[:.]/gu, '-')}.jsonl`;
  const target = path.join(genDir, stamp.endsWith('.jsonl') ? stamp : `${stamp}.jsonl`);
  const sanitized: GenAiAggregateRow[] = rows.map((r) => ({
    ...r,
    positionAvailable: false,
    queryBreakdownAvailable: false,
  }));
  const payload = sanitized.map((r) => JSON.stringify(r)).join('\n');
  await writeFile(target, payload ? `${payload}\n` : '');
  return { file: target, count: sanitized.length };
}

export async function loadGenAiRows(
  ledgerDir: string,
  allowUnsafePath = false,
): Promise<GenAiAggregateRow[]> {
  assertSafeLedgerDir(ledgerDir, allowUnsafePath);
  const genDir = path.join(ledgerDir, 'genai');
  let entries: string[];
  try {
    entries = (await readdir(genDir)).filter((name) => name.endsWith('.jsonl')).sort();
  } catch {
    return [];
  }
  const map = new Map<string, GenAiAggregateRow>();
  for (const file of entries) {
    const raw = await readFile(path.join(genDir, file), 'utf8');
    for (const line of raw.split(/\r?\n/u)) {
      if (!line.trim()) continue;
      const row = JSON.parse(line) as GenAiAggregateRow;
      map.set(
        `${row.date}|${row.surface}|${row.locale}|${row.groundingQuerySample ?? ''}`,
        {
          ...row,
          positionAvailable: false,
          queryBreakdownAvailable: false,
        },
      );
    }
  }
  return [...map.values()];
}
