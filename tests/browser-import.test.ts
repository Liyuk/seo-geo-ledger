import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSyntheticDemoDataset } from '../src/demo/synthetic-dataset.ts';
import { parseGscCsv } from '../src/ledger/gsc-core.ts';
import {
  applyBotLogsToBundle,
  applyGscCsvToBundle,
  applyLlmsTxtToBundle,
  applyRobotsTxtToBundle,
  createSampleGscCsv,
  detectLocalImportKind,
} from '../src/shared/browser-import.ts';

test('detectLocalImportKind classifies GSC CSV, robots.txt, llms.txt, and JSONL bot logs', () => {
  assert.equal(
    detectLocalImportKind('Queries.csv', 'Top queries,Clicks,Impressions,CTR,Position\nfoo,1,10,10%,4\n'),
    'gsc-csv',
  );
  assert.equal(
    detectLocalImportKind('custom-export.txt', '热门查询,点击次数,展示次数,点击率,排名\n测试,2,20,10%,8\n'),
    'gsc-csv',
  );
  assert.equal(
    detectLocalImportKind('robots.txt', 'User-agent: GPTBot\nDisallow: /\n'),
    'robots-txt',
  );
  assert.equal(
    detectLocalImportKind('llms.txt', '# Docs\n- [Guide](https://example.com/guide/)\n'),
    'llms-txt',
  );
  assert.equal(
    detectLocalImportKind('edge-access.jsonl', '{"userAgent":"GPTBot/1.0","path":"/docs/","status":200}\n'),
    'bot-logs-jsonl',
  );
  assert.equal(detectLocalImportKind('notes.png', 'binary'), 'unknown');
});

test('applyGscCsvToBundle parses English and Chinese GSC Queries.csv headers and updates KPIs & flags', async () => {
  const base = await buildSyntheticDemoDataset();

  const enCsv = [
    'Top queries,Clicks,Impressions,CTR,Position',
    '"api rate limit 429 retry-after",140,"1,000",14.0%,2.1',
    '"webhook signature verification hmac",110,900,12.22%,2.5',
    '"oauth pkce setup s256",6,800,0.75%,2.3', // low-ctr (< half Pos 1-3 median)
    '"idempotency key retry backoff",12,400,3.0%,12.5', // sprint (pos 8-20)
    '"grpc bidirectional streaming circuit breaker",2,180,1.11%,19.0', // content gap + sprint
  ].join('\n');

  const enRes = applyGscCsvToBundle(base, enCsv, 'Queries.csv');
  assert.equal(enRes.bundle.ledgerReport.totalQueries, 5);
  assert.equal(enRes.bundle.ledgerReport.totalImpressions, 3280);
  assert.equal(enRes.bundle.ledgerReport.totalClicks, 270);
  assert.ok(enRes.bundle.ledgerReport.flagCounts.sprint >= 2);
  assert.ok(enRes.bundle.ledgerReport.flagCounts['low-ctr'] >= 1);
  assert.ok(enRes.bundle.ledgerReport.flagCounts.gap >= 1);
  assert.equal(enRes.bundle.ledgerReport.genAiSummary.rows.length, 0);

  const zhCsv = [
    '\uFEFF热门查询,点击次数,展示次数,点击率,排名',
    '"api 限流 429 重试",95,700,13.57%,2.0',
    '"webhook 签名校验",80,650,12.31%,2.8',
    '"oauth pkce 接入",4,600,0.67%,2.2', // low-ctr
    '"幂等键 重试退避",10,320,3.13%,13.5', // sprint
    '"边缘网关 mtls 双向认证 教程",1,150,0.67%,24.0', // gap
  ].join('\n');

  const zhRes = applyGscCsvToBundle(base, zhCsv, '查询.csv');
  assert.equal(zhRes.bundle.ledgerReport.totalQueries, 5);
  assert.equal(zhRes.bundle.ledgerReport.totalImpressions, 2420);
  assert.equal(zhRes.bundle.ledgerReport.totalClicks, 190);
  assert.ok(zhRes.bundle.ledgerReport.flagCounts.sprint >= 1);
  assert.ok(zhRes.bundle.ledgerReport.flagCounts['low-ctr'] >= 1);
  assert.ok(zhRes.bundle.ledgerReport.flagCounts.gap >= 1);

  // CTR fallback when Clicks column is omitted
  const ctrOnlyRows = parseGscCsv('Top queries,Impressions,CTR,Position\n"rate limit",200,12.5%,4.0\n');
  assert.equal(ctrOnlyRows[0]?.clicks, 25);

  // Built-in sample CSV round-trips cleanly in both EN and ZH
  const sampleEn = applyGscCsvToBundle(base, createSampleGscCsv('en'), 'gsc-queries-sample.csv');
  const sampleZh = applyGscCsvToBundle(base, createSampleGscCsv('zh'), 'gsc-queries-sample-zh.csv');
  assert.equal(sampleEn.bundle.ledgerReport.totalQueries, 12);
  assert.equal(sampleZh.bundle.ledgerReport.totalQueries, 12);
});

test('applyRobotsTxtToBundle, applyLlmsTxtToBundle, and applyBotLogsToBundle re-evaluate live without losing invariants', async () => {
  const base = await buildSyntheticDemoDataset();

  const strictRobots = [
    'User-agent: OAI-SearchBot',
    'Disallow: /en/docs/rate-limits/',
    'User-agent: GPTBot',
    'Allow: /',
    'User-agent: *',
    'Allow: /',
    `Sitemap: ${base.domain}/sitemap-index.xml`,
  ].join('\n');

  const robotsRes = applyRobotsTxtToBundle(
    base,
    base.geoReport,
    strictRobots,
    base.botLogRows ?? [],
    'robots.txt',
  );
  // OAI-SearchBot runs on /en/docs/rate-limits/ (3 runs) must become Excluded, never Pass!
  const oaiRateRuns = robotsRes.bundle.geoReport.observations.filter(
    (o) => o.engine === 'ChatGPT Search' && o.target_url === '/en/docs/rate-limits/',
  );
  assert.equal(oaiRateRuns.length, 3);
  assert.ok(oaiRateRuns.every((r) => r.coverageState === 'Excluded' && r.lifecycleState === 'Blocked'));
  assert.equal(robotsRes.bundle.contractReport.robotsSitemapValid, true);

  // Check llms.txt live validation
  const customLlms = [
    '# Custom Index',
    `- [Rate Limits](${base.domain}/en/docs/rate-limits/)`,
    `- [Noindex Leak](${base.domain}/docs/internal-search/)`,
    `- [Missing](${base.domain}/en/docs/nonexistent/)`,
  ].join('\n');
  const llmsRes = applyLlmsTxtToBundle(robotsRes.bundle, customLlms, 'llms.txt');
  assert.equal(llmsRes.bundle.contractReport.llmsTxtReport.totalLinks, 3);
  assert.equal(llmsRes.bundle.contractReport.llmsTxtReport.validCount, 1);
  assert.equal(llmsRes.bundle.contractReport.llmsTxtReport.noindexLinkCount, 1);
  assert.equal(llmsRes.bundle.contractReport.llmsTxtReport.deadLinkCount, 1);

  // Check JSONL bot logs live recomputation against strictRobots
  const customJsonl = [
    JSON.stringify({ timestamp: '2026-12-16T10:00:00Z', userAgent: 'OAI-SearchBot/1.0', path: '/en/docs/rate-limits/', status: 200 }),
    JSON.stringify({ timestamp: '2026-12-16T10:01:00Z', userAgent: 'GPTBot/1.2', path: '/en/docs/rate-limits/', status: 403 }),
  ].join('\n');
  const logRes = applyBotLogsToBundle(llmsRes.bundle, customJsonl, strictRobots, 'edge.jsonl');
  assert.equal(logRes.bundle.botLogReport.matchedBotRows, 2);
  assert.equal(logRes.bundle.botLogReport.disallowedServed200Count, 1);
  assert.equal(logRes.bundle.botLogReport.allowedWafBlockedCount, 1);
});
