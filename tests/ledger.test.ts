import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  assertSafeLedgerDir,
  buildLedgerReport,
  ingestGenAiRows,
  ingestWebRows,
  loadDeduplicatedWebRows,
  loadGenAiRows,
  parseGenAiAggregateJson,
  parseGscCsv,
} from '../src/ledger/index.ts';
import type { LedgerDocument } from '../src/shared/types.ts';

test('Privacy boundary guard blocks writing GSC ledger inside dist/, docs/, or public/', () => {
  assert.throws(() => assertSafeLedgerDir('/repo/dist/seo'), /Privacy boundary error/);
  assert.throws(() => assertSafeLedgerDir('/repo/docs/gsc'), /Privacy boundary error/);
  assert.throws(() => assertSafeLedgerDir('/repo/public/data'), /Privacy boundary error/);
  assert.doesNotThrow(() => assertSafeLedgerDir('/repo/.seo-geo-ledger'));
});

test('Append-only JSONL deduplicates on date|page|query and segregates GenAI aggregates', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'sgl-ledger-test-'));
  try {
    const csv1 = `Top queries,Page,Clicks,Impressions,Position\n"oauth pkce setup",/en/docs/oauth/,10,200,11.0\n`;
    const csv2 = `热门查询,网页,点击次数,展示次数,排名\n"oauth pkce setup",/en/docs/oauth/,14,210,9.5\n`;
    const rows1 = parseGscCsv(csv1, { date: '2026-12-01' });
    const rows2 = parseGscCsv(csv2, { date: '2026-12-01' });

    await ingestWebRows(tmp, rows1, { snapshotName: '001-snap.jsonl' });
    await ingestWebRows(tmp, rows2, { snapshotName: '002-snap.jsonl' });

    const deduped = await loadDeduplicatedWebRows(tmp);
    assert.equal(deduped.length, 1);
    assert.equal(deduped[0]?.clicks, 14);
    assert.equal(deduped[0]?.impressions, 210);

    const genRows = parseGenAiAggregateJson([
      {
        date: '2026-12-07',
        surface: 'ai-overviews',
        locale: 'en',
        clicks: 42,
        impressions: 900,
        position: 5, // Must NOT survive as numeric rank!
      },
    ]);
    await ingestGenAiRows(tmp, genRows, { snapshotName: '001-genai.jsonl' });
    const loadedGen = await loadGenAiRows(tmp);
    assert.equal(loadedGen.length, 1);
    assert.equal(loadedGen[0]?.positionAvailable, false);
    assert.equal(loadedGen[0]?.queryBreakdownAvailable, false);
    assert.equal('position' in loadedGen[0]!, false);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('Hard answerability gate rejects meta-keywords-only stuffing and enforces 3-Question Gate', () => {
  const docs: LedgerDocument[] = [
    {
      url: '/en/docs/rate-limits/',
      locale: 'en',
      title: 'API Rate Limits & 429 Handling',
      description: 'Guide to rate limits.',
      // Stuffed meta keywords for unrelated topic must NOT qualify this page!
      keywords: ['graphql federation query cost limit'],
      links: [],
      excerpts: ['# Rate Limits\n\nHandle HTTP 429 Retry-After headers and token buckets. Mentioning webhook signature verification here without linking.'],
      isStaticPage: true,
      recentUseCount: 50,
    },
    {
      url: '/en/docs/webhooks/',
      locale: 'en',
      title: 'Webhook Signature Verification',
      description: 'Verify HMAC-SHA256 webhook signatures.',
      keywords: ['webhook signature verification'],
      links: [],
      excerpts: ['# Webhook Signature Verification\n\nVerify HMAC-SHA256 signatures cleanly.'],
      isStaticPage: true,
      recentUseCount: 25,
    },
  ];

  const webRows = [
    // Covered query + internal link opp from rate-limits -> webhooks
    { date: '2026-11-01', page: '/en/docs/webhooks/', query: 'webhook signature verification', clicks: 20, impressions: 100, position: 3.0 },
    { date: '2026-12-01', page: '/en/docs/webhooks/', query: 'webhook signature verification', clicks: 24, impressions: 120, position: 2.8 },
    // Sprint query pos 12
    { date: '2026-12-01', page: '/en/docs/rate-limits/', query: 'api rate limits 429', clicks: 3, impressions: 90, position: 12.0 },
    // Content gap: page has stuffed keywords, NO visible coverage & NO observed GSC on that doc
    { date: '2026-12-01', page: '/en/docs/nonexistent/', query: 'graphql federation query cost limit', clicks: 1, impressions: 45, position: 18.0 },
  ];

  const report = buildLedgerReport({
    webRows,
    documents: docs,
    governanceByQuery: {
      // Missing owner/exit rule -> should be held in RESEARCH_QUEUE!
    },
  });

  const stuffedGap = report.matches.find((m) => m.keyword === 'graphql federation query cost limit');
  assert.ok(stuffedGap);
  assert.equal(stuffedGap.primary, null); // Stuffed meta keywords rejected!
  assert.equal(stuffedGap.gap, true);
  assert.equal(stuffedGap.answerabilityGate.gatePassed, false);
  assert.equal(stuffedGap.answerabilityGate.proposedAction, 'RESEARCH_QUEUE');

  const webhookMatch = report.matches.find((m) => m.keyword === 'webhook signature verification');
  assert.ok(webhookMatch?.linkOpportunities.includes('/en/docs/rate-limits/'));
  assert.equal(webhookMatch?.answerabilityGate.proposedAction, 'UPDATE_EXISTING');
});
