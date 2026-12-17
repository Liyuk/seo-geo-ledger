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
  runLocalHtmlAudit,
  runLocalSitemapAudit,
} from '../src/shared/browser-import.ts';

test('detectLocalImportKind classifies GSC CSV, robots.txt, llms.txt, HTML, sitemap.xml, and JSONL bot logs', () => {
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
  assert.equal(
    detectLocalImportKind('pasted-input', '<!doctype html><html lang="en"><head><title>Hi</title></head></html>'),
    'html',
  );
  assert.equal(
    detectLocalImportKind('pasted-input', '<urlset><url><loc>https://liyuk.com/</loc></url></urlset>'),
    'sitemap-xml',
  );
  assert.equal(detectLocalImportKind('notes.png', 'binary'), 'unknown');
});

test('applyGscCsvToBundle parses English and Chinese GSC Queries.csv headers and updates KPIs & flags', async () => {
  const base = await buildSyntheticDemoDataset();

  const enCsv = [
    'Top queries,Clicks,Impressions,CTR,Position',
    '"astro static blog starter fourfold",140,"1,000",14.0%,2.1',
    '"deepseek harness multi-source model fallback router",110,900,12.22%,2.5',
    '"technical SEO checklist",6,800,0.75%,2.3', // low-ctr (< half Pos 1-3 median)
    '"AI assistant for a blog",12,400,3.0%,12.5', // sprint (pos 8-20)
    '"astro pagefind bilingual search indexing",2,180,1.11%,19.0', // content gap + sprint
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
    '"Astro 个人博客框架 Fourfold",95,700,13.57%,2.0',
    '"DeepSeek Harness 多模型路由 fallback",80,650,12.31%,2.8',
    '"技术 SEO",4,600,0.67%,2.2', // low-ctr
    '"博客 AI 助手",10,320,3.13%,13.5', // sprint
    '"cloudflare workers 边缘缓存 与 seo 抓取预算",1,150,0.67%,24.0', // gap
  ].join('\n');

  const zhRes = applyGscCsvToBundle(base, zhCsv, '查询.csv');
  assert.equal(zhRes.bundle.ledgerReport.totalQueries, 5);
  assert.equal(zhRes.bundle.ledgerReport.totalImpressions, 2420);
  assert.equal(zhRes.bundle.ledgerReport.totalClicks, 190);
  assert.ok(zhRes.bundle.ledgerReport.flagCounts.sprint >= 1);
  assert.ok(zhRes.bundle.ledgerReport.flagCounts['low-ctr'] >= 1);
  assert.ok(zhRes.bundle.ledgerReport.flagCounts.gap >= 1);

  const ctrOnlyRows = parseGscCsv('Top queries,Impressions,CTR,Position\n"fourfold",200,12.5%,4.0\n');
  assert.equal(ctrOnlyRows[0]?.clicks, 25);

  const sampleEn = applyGscCsvToBundle(base, createSampleGscCsv('en'), 'gsc-queries-sample.csv');
  const sampleZh = applyGscCsvToBundle(base, createSampleGscCsv('zh'), 'gsc-queries-sample-zh.csv');
  assert.equal(sampleEn.bundle.ledgerReport.totalQueries, 12);
  assert.equal(sampleZh.bundle.ledgerReport.totalQueries, 12);
});

test('applyRobotsTxtToBundle, applyLlmsTxtToBundle, applyBotLogsToBundle, and local HTML/sitemap auditors enforce invariants', async () => {
  const base = await buildSyntheticDemoDataset();

  const strictRobots = [
    'User-agent: OAI-SearchBot',
    'Disallow: /en/projects/2026/08/astro-fourfold/',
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
  const oaiFourfoldRuns = robotsRes.bundle.geoReport.observations.filter(
    (o) => o.engine === 'ChatGPT Search' && o.target_url === '/en/projects/2026/08/astro-fourfold/',
  );
  assert.equal(oaiFourfoldRuns.length, 3);
  assert.ok(oaiFourfoldRuns.every((r) => r.coverageState === 'Excluded' && r.lifecycleState === 'Blocked'));
  assert.equal(robotsRes.bundle.contractReport.robotsSitemapValid, true);

  const customLlms = [
    '# Custom Index',
    `- [Astro Fourfold](${base.domain}/en/projects/2026/08/astro-fourfold/)`,
    `- [Missing](${base.domain}/en/writing/2026/08/nonexistent/)`,
  ].join('\n');
  const llmsRes = applyLlmsTxtToBundle(robotsRes.bundle, customLlms, 'llms.txt');
  assert.equal(llmsRes.bundle.contractReport.llmsTxtReport.totalLinks, 2);
  assert.equal(llmsRes.bundle.contractReport.llmsTxtReport.validCount, 1);
  assert.equal(llmsRes.bundle.contractReport.llmsTxtReport.deadLinkCount, 1);

  const customJsonl = [
    JSON.stringify({ timestamp: '2026-12-16T10:00:00Z', userAgent: 'OAI-SearchBot/1.0', path: '/en/projects/2026/08/astro-fourfold/', status: 200 }),
    JSON.stringify({ timestamp: '2026-12-16T10:01:00Z', userAgent: 'GPTBot/1.2', path: '/en/projects/2026/08/astro-fourfold/', status: 403 }),
  ].join('\n');
  const logRes = applyBotLogsToBundle(llmsRes.bundle, customJsonl, strictRobots, 'edge.jsonl');
  assert.equal(logRes.bundle.botLogReport.matchedBotRows, 2);
  assert.equal(logRes.bundle.botLogReport.disallowedServed200Count, 1);
  assert.equal(logRes.bundle.botLogReport.allowedWafBlockedCount, 1);

  const htmlAudit = runLocalHtmlAudit(
    '<!doctype html><html lang="en"><head><title>Staging PR: Astro Fourfold Static Blog Deployment & SEO Guide (2026)</title><link rel="canonical" href="https://liyuk.com/en/test/"><link rel="alternate" hreflang="en" href="https://liyuk.com/en/test/"></head><body><main><h1>Test</h1><p>Body text with enough length to pass SSR readability checks cleanly.</p></main></body></html>',
    base.domain,
  );
  assert.equal(htmlAudit.result.record.status, 'Fail');
  assert.equal(htmlAudit.result.record.titleWidth, 68);
  assert.ok(htmlAudit.result.fixSnippets.length >= 2);

  const smAudit = runLocalSitemapAudit(
    '<urlset><url><loc>https://liyuk.com/projects/2026/08/astro-fourfold/</loc></url><url><loc>https://foreign.example/bad/</loc></url></urlset>',
    base,
  );
  assert.equal(smAudit.result.validOriginUrls, 1);
  assert.equal(smAudit.result.foreignOriginUrls.length, 1);
});
