import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  auditMigrationRules,
  auditPages,
  buildSiteAuditIssues,
  parseMigrationCsv,
} from '../audit/index.ts';
import {
  buildIncidentTriagePacket,
  evaluateExperimentProtocol,
  freezeExperimentSpec,
} from '../experiments/index.ts';
import { analyzeBotLogs, evaluateGeoLedger } from '../geo/index.ts';
import {
  buildLedgerReport,
  type CandidateGovernanceSpec,
} from '../ledger/index.ts';
import { sha256Hex } from '../shared/hash.ts';
import type {
  BotAccessLogRow,
  ContaminationEvent,
  DemoDatasetBundle,
  ExperimentDailyPoint,
  ExperimentObservationRow,
  ExperimentSpec,
  GenAiAggregateRow,
  GeoObservationInput,
  GeoSourcePageRecord,
  GscRow,
  IndexingQueueItem,
  LedgerDocument,
} from '../shared/types.ts';
import {
  LIYUK_LLMS_TXT,
  LIYUK_MIGRATIONS_CSV,
  LIYUK_ORIGIN,
  LIYUK_ROBOTS_TXT,
  REAL_LIYUK_ARTICLES,
  STAGING_REGRESSION_FIXTURES,
  type RealSiteArticlePair,
  type StagingRegressionFixturePair,
} from './real-site-snapshot.ts';

export const DEMO_SEED = 20261214;
export const DEMO_ORIGIN = LIYUK_ORIGIN;

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createMinimalPngBuffer(width: number, height: number): Buffer {
  const buf = Buffer.alloc(33);
  buf.writeUInt32BE(0x89504e47, 0);
  buf.writeUInt32BE(0x0d0a1a0a, 4);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'latin1');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8;
  buf[25] = 2;
  return buf;
}

function escAttr(str: string): string {
  return str
    .replace(/&/gu, '&amp;')
    .replace(/"/gu, '&quot;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;');
}

function buildHtmlPage(opts: {
  origin: string;
  lang: string;
  title: string;
  seoTitle: string;
  description: string;
  heading: string;
  bodyHtml: string;
  canonical: string;
  alternates: Record<string, string>;
  publishedAt: string;
  ogImage?: string;
}): string {
  const altTags = Object.entries(opts.alternates)
    .map(([hl, href]) => `<link rel="alternate" hreflang="${escAttr(hl)}" href="${escAttr(href)}">`)
    .join('\n  ');
  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${opts.origin}/#website`, url: `${opts.origin}/` },
      {
        '@type': 'WebPage',
        '@id': `${opts.canonical}#webpage`,
        url: opts.canonical,
        inLanguage: opts.lang,
        name: opts.seoTitle,
      },
      {
        '@type': 'TechArticle',
        '@id': `${opts.canonical}#article`,
        url: opts.canonical,
        inLanguage: opts.lang,
        headline: opts.title,
        datePublished: opts.publishedAt,
      },
    ],
  })}</script>`;

  const ogImg = opts.ogImage ?? `${opts.origin}/og/default-card.png`;
  return `<!doctype html>
<html lang="${escAttr(opts.lang)}">
<head>
  <meta charset="utf-8">
  <title>${escAttr(opts.seoTitle)}</title>
  <meta name="description" content="${escAttr(opts.description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${escAttr(opts.canonical)}">
  ${altTags}
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escAttr(opts.seoTitle)}">
  <meta property="og:description" content="${escAttr(opts.description)}">
  <meta property="og:url" content="${escAttr(opts.canonical)}">
  <meta property="og:image" content="${escAttr(ogImg)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  ${jsonLd}
</head>
<body>
  <main>
    <h1>${escAttr(opts.heading)}</h1>
    ${opts.bodyHtml}
  </main>
</body>
</html>`;
}

export async function buildSyntheticDemoDataset(): Promise<DemoDatasetBundle> {
  const rng = createRng(DEMO_SEED);
  const origin = LIYUK_ORIGIN;

  // -------------------------------------------------------------------------
  // 1. Build 44 real public liyuk.com pages + 4 staging PR fixture pages = 48
  //    and run real auditPages() + auditMigrationRules() + buildSiteAuditIssues()
  // -------------------------------------------------------------------------
  const allPairs: (RealSiteArticlePair | StagingRegressionFixturePair)[] = [
    ...REAL_LIYUK_ARTICLES,
    ...STAGING_REGRESSION_FIXTURES,
  ];

  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'sgl-liyuk-dist-'));
  const documents: LedgerDocument[] = [];
  let contractReport;
  try {
    await mkdir(path.join(tempDir, 'og'), { recursive: true });
    await writeFile(path.join(tempDir, 'og', 'default-card.png'), createMinimalPngBuffer(1200, 630));

    const sitemapRoutes: string[] = [];

    for (let i = 0; i < allPairs.length; i += 1) {
      const pair = allPairs[i]!;
      const zhCanonical = `${origin}${pair.zhRoute}`;
      const enCanonical = `${origin}${pair.enRoute}`;

      const isMissingReciprocalEn =
        pair.isFixture === true && pair.fixtureKind === 'missing-reciprocal-en-hreflang';

      const zhLinksHtml = pair.linksTo
        .map((l) => `<a href="${origin}${l}">${l}</a>`)
        .join(' ');
      const enLinksHtml = pair.linksTo
        .map((l) => `<a href="${origin}/en${l}">/en${l}</a>`)
        .join(' ');

      const neighbor = REAL_LIYUK_ARTICLES[(i + 5) % REAL_LIYUK_ARTICLES.length]!;
      const extraZhMention =
        !pair.isFixture && i % 3 === 0
          ? ` 相关延伸话题也常涉及「${neighbor.zh.primaryQuery}」。`
          : '';
      const extraEnMention =
        !pair.isFixture && i % 3 === 0
          ? ` Readers exploring ${neighbor.en.primaryQuery} also compare this workflow.`
          : '';

      const zhAlternates: Record<string, string> = isMissingReciprocalEn
        ? { 'zh-CN': zhCanonical, 'x-default': zhCanonical } // Intentionally omits en backlink!
        : { 'zh-CN': zhCanonical, en: enCanonical, 'x-default': zhCanonical };

      const enAlternates: Record<string, string> = {
        'zh-CN': zhCanonical,
        en: enCanonical,
        'x-default': zhCanonical,
      };

      const zhHtml = buildHtmlPage({
        origin,
        lang: 'zh-CN',
        title: pair.zh.title,
        seoTitle: pair.zh.seoTitle,
        description: pair.zh.description,
        heading: pair.zh.title,
        canonical: zhCanonical,
        alternates: zhAlternates,
        publishedAt: pair.zh.publishedAt,
        bodyHtml: `<p>${escAttr(pair.zh.description)}</p><p>${escAttr(pair.zh.snippet)}${escAttr(extraZhMention)}</p><p>参考：${zhLinksHtml} · 字数约 ${pair.zh.wordCount}</p>`,
      });

      const enHtml = buildHtmlPage({
        origin,
        lang: 'en',
        title: pair.en.title,
        seoTitle: pair.en.seoTitle,
        description: pair.en.description,
        heading: pair.en.title,
        canonical: enCanonical,
        alternates: enAlternates,
        publishedAt: pair.en.publishedAt,
        bodyHtml: `<p>${escAttr(pair.en.description)}</p><p>${escAttr(pair.en.snippet)}${escAttr(extraEnMention)}</p><p>Related: ${enLinksHtml} · ~${pair.en.wordCount} words</p>`,
      });

      const zhFile = path.join(tempDir, pair.zhRoute.slice(1), 'index.html');
      const enFile = path.join(tempDir, pair.enRoute.slice(1), 'index.html');
      await mkdir(path.dirname(zhFile), { recursive: true });
      await mkdir(path.dirname(enFile), { recursive: true });
      await writeFile(zhFile, zhHtml);
      await writeFile(enFile, enHtml);

      sitemapRoutes.push(zhCanonical, enCanonical);

      if (!pair.isFixture) {
        documents.push({
          url: pair.zhRoute,
          locale: 'zh-CN',
          title: pair.zh.title,
          description: pair.zh.description,
          keywords: [pair.zh.primaryQuery, ...pair.zh.relatedQueries],
          links: pair.linksTo,
          excerpts: [
            `# ${pair.zh.title}\n\n${pair.zh.description}\n\n${pair.zh.snippet}${extraZhMention}`,
          ],
          isStaticPage: true,
          recentUseCount: Math.max(40, Math.round(pair.zh.wordCount / 25)),
          owner: 'liyuk',
        });
        documents.push({
          url: pair.enRoute,
          locale: 'en',
          title: pair.en.title,
          description: pair.en.description,
          keywords: [pair.en.primaryQuery, ...pair.en.relatedQueries],
          links: pair.linksTo.map((l) => `/en${l}`),
          excerpts: [
            `# ${pair.en.title}\n\n${pair.en.description}\n\n${pair.en.snippet}${extraEnMention}`,
          ],
          isStaticPage: true,
          recentUseCount: Math.max(40, Math.round(pair.en.wordCount / 10)),
          owner: 'liyuk',
        });
      }
    }

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>\n`;
    await writeFile(path.join(tempDir, 'sitemap-0.xml'), sitemapXml);
    await writeFile(path.join(tempDir, 'robots.txt'), LIYUK_ROBOTS_TXT);
    await writeFile(path.join(tempDir, 'llms.txt'), LIYUK_LLMS_TXT);

    contractReport = await auditPages({
      distDir: tempDir,
      origin,
      titleBudget: 60,
      requireJsonLd: true,
      requireOg: true,
      requireSitemap: true,
      requireRobots: true,
    });
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }

  contractReport.distDir = 'liyuk.com/dist';
  for (const p of contractReport.pages) {
    p.file = `dist${p.route}index.html`;
  }

  const migrationReport = auditMigrationRules(
    parseMigrationCsv(LIYUK_MIGRATIONS_CSV),
    contractReport,
  );

  const siteAuditIssues = buildSiteAuditIssues({
    contractReport,
    migrationReport,
  });

  // -------------------------------------------------------------------------
  // 2. 180 Realistic Bilingual GSC Queries for liyuk.com + GenAI Aggregates
  //    (Explicitly tagged as sample telemetry until real Queries.csv is dropped)
  // -------------------------------------------------------------------------
  const webRows: GscRow[] = [];
  const baseMonday = new Date('2026-09-21T00:00:00Z');
  const weekDates = Array.from({ length: 12 }, (_, w) => {
    const d = new Date(baseMonday.getTime() + w * 7 * 86_400_000);
    return d.toISOString().slice(0, 10);
  });

  const querySpecs: {
    query: string;
    page: string;
    secondPage?: string;
    pattern: 'healthy' | 'sprint' | 'low-ctr' | 'declining' | 'new' | 'cannibal' | 'gap';
  }[] = [];

  for (let i = 0; i < REAL_LIYUK_ARTICLES.length; i += 1) {
    const pair = REAL_LIYUK_ARTICLES[i]!;
    const enCandidates = [
      pair.en.primaryQuery,
      ...pair.en.relatedQueries,
      `${pair.en.primaryQuery} architecture`,
    ].slice(0, 4);
    const zhCandidates = [
      pair.zh.primaryQuery,
      ...pair.zh.relatedQueries,
      `${pair.zh.primaryQuery} 实践`,
    ].slice(0, 4);

    enCandidates.forEach((qStr, m) => {
      const pattern: typeof querySpecs[number]['pattern'] =
        i % 5 === 0 && m === 1
          ? 'sprint'
          : i % 4 === 1 && m === 0
            ? 'low-ctr'
            : i % 6 === 2 && m === 2
              ? 'cannibal'
              : i % 7 === 3 && m === 1
                ? 'declining'
                : i % 8 === 4 && m === 3
                  ? 'new'
                  : 'healthy';
      const neighborPair = REAL_LIYUK_ARTICLES[(i + 1) % REAL_LIYUK_ARTICLES.length]!;
      querySpecs.push({
        query: qStr,
        page: pair.enRoute,
        secondPage: pattern === 'cannibal' ? neighborPair.enRoute : undefined,
        pattern,
      });
    });

    zhCandidates.forEach((qStr, m) => {
      const pattern: typeof querySpecs[number]['pattern'] =
        i % 5 === 0 && m === 1
          ? 'sprint'
          : i % 4 === 2 && m === 0
            ? 'low-ctr'
            : i % 6 === 1 && m === 2
              ? 'cannibal'
              : i % 7 === 4 && m === 1
                ? 'declining'
                : i % 8 === 3 && m === 3
                  ? 'new'
                  : 'healthy';
      const neighborPair = REAL_LIYUK_ARTICLES[(i + 1) % REAL_LIYUK_ARTICLES.length]!;
      querySpecs.push({
        query: qStr,
        page: pair.zhRoute,
        secondPage: pattern === 'cannibal' ? neighborPair.zhRoute : undefined,
        pattern,
      });
    });
  }

  // Deduplicate query strings and take 174 mapped + 6 distinct Content Gaps = 180 queries!
  const seenQuerySet = new Set<string>();
  const uniqueSpecs: typeof querySpecs = [];
  for (const spec of querySpecs) {
    const key = spec.query.toLowerCase();
    if (seenQuerySet.has(key)) continue;
    seenQuerySet.add(key);
    uniqueSpecs.push(spec);
    if (uniqueSpecs.length === 174) break;
  }

  // Fill up to 174 if needed with distinct topic modifiers
  let padIdx = 0;
  while (uniqueSpecs.length < 174) {
    const p = REAL_LIYUK_ARTICLES[padIdx % REAL_LIYUK_ARTICLES.length]!;
    const isEn = padIdx % 2 === 0;
    const q = isEn
      ? `${p.en.primaryQuery} field notes ${Math.floor(padIdx / 2) + 1}`
      : `${p.zh.primaryQuery} 复盘记录 ${Math.floor(padIdx / 2) + 1}`;
    if (!seenQuerySet.has(q.toLowerCase())) {
      seenQuerySet.add(q.toLowerCase());
      uniqueSpecs.push({
        query: q,
        page: isEn ? p.enRoute : p.zhRoute,
        pattern: padIdx % 4 === 0 ? 'sprint' : 'healthy',
      });
    }
    padIdx += 1;
  }

  const gapQueries: { query: string; page: string }[] = [
    { query: 'astro pagefind bilingual search indexing', page: '/en/projects/2026/08/astro-fourfold/' },
    { query: 'cloudflare pages cache rules for bilingual astro', page: '/en/writing/2026/08/seo-technical-system/' },
    { query: 'llm mcp server readonly stdio contract', page: '/en/projects/2026/08/quota-router/' },
    { query: 'cloudflare workers 边缘缓存 与 seo 抓取预算', page: '/writing/2026/08/seo-technical-system/' },
    { query: 'sqlite fts5 静态博客 混合检索 延迟评测', page: '/writing/2026/10/blog-rag-retrieval-experiment/' },
    { query: 'gsc genai api 2026 指标口径 排查', page: '/writing/2026/08/seo-to-geo-engineering/' },
  ];
  for (const gq of gapQueries) {
    uniqueSpecs.push({ query: gq.query, page: gq.page, pattern: 'gap' });
  }

  for (let qIdx = 0; qIdx < uniqueSpecs.length; qIdx += 1) {
    const qs = uniqueSpecs[qIdx]!;
    for (let w = 0; w < 12; w += 1) {
      if (qs.pattern === 'new' && w < 8) continue;
      const date = weekDates[w]!;
      let baseImp = 38 + Math.floor(rng() * 120);
      let pos = qIdx % 2 === 0 ? 1.6 + rng() * 1.7 : 4.3 + rng() * 2.9;
      let ctrMult = qIdx % 2 === 0 ? 0.11 + rng() * 0.05 : 0.064 + rng() * 0.028;

      if (qs.pattern === 'sprint') {
        pos = 9.2 + rng() * 8.8;
        ctrMult = 0.025 + rng() * 0.015;
      } else if (qs.pattern === 'low-ctr') {
        pos = 2.0 + rng() * 1.6;
        ctrMult = 0.011 + rng() * 0.008;
      } else if (qs.pattern === 'declining') {
        baseImp = w < 8 ? 145 + Math.floor(rng() * 55) : 28 + Math.floor(rng() * 18);
        pos = w < 8 ? 4.4 : 11.4;
      } else if (qs.pattern === 'gap') {
        baseImp = 26 + Math.floor(rng() * 28);
        pos = 18.5 + rng() * 13;
        ctrMult = 0.008;
      }

      const imp = Math.max(5, Math.round(baseImp * (0.85 + rng() * 0.3)));
      const clicks = Math.max(0, Math.round(imp * ctrMult));

      if (qs.pattern === 'cannibal' && qs.secondPage) {
        const impA = Math.round(imp * 0.54);
        const impB = imp - impA;
        webRows.push({
          date,
          page: qs.page,
          query: qs.query,
          clicks: Math.round(clicks * 0.55),
          impressions: impA,
          position: Number((pos + 0.3).toFixed(1)),
          searchType: 'web',
        });
        webRows.push({
          date,
          page: qs.secondPage,
          query: qs.query,
          clicks: Math.max(0, clicks - Math.round(clicks * 0.55)),
          impressions: impB,
          position: Number((pos + 1.2).toFixed(1)),
          searchType: 'web',
        });
      } else {
        webRows.push({
          date,
          page: qs.pattern === 'gap' ? '/en/writing/2026/08/unmatched-draft/' : qs.page,
          query: qs.query,
          clicks,
          impressions: imp,
          position: Number(pos.toFixed(1)),
          searchType: 'web',
        });
      }
    }
  }

  const governanceByQuery: Record<string, CandidateGovernanceSpec> = {
    'astro pagefind bilingual search indexing': {
      query: 'astro pagefind bilingual search indexing',
      owner: 'liyuk',
      reviewWindowDays: 90,
      retirementRule: 'Merge into astro-fourfold post if 90d impressions < 40',
    },
    'sqlite fts5 静态博客 混合检索 延迟评测': {
      query: 'sqlite fts5 静态博客 混合检索 延迟评测',
      owner: 'liyuk',
      reviewWindowDays: 60,
      retirementRule: 'Merge into blog-rag-retrieval-experiment if benchmark delta < 5%',
    },
    'gsc genai api 2026 指标口径 排查': {
      query: 'gsc genai api 2026 指标口径 排查',
      explicitRejectionReason: 'Covered by seo-to-geo-engineering section update rather than standalone article.',
    },
  };

  const genAiRows: GenAiAggregateRow[] = [
    { date: '2026-12-07', surface: 'ai-overviews', locale: 'en', clicks: 194, impressions: 6420, ctr: 194 / 6420, positionAvailable: false, queryBreakdownAvailable: false, note: 'Sample GSC GenAI slice (AI Overviews): average position omitted by Google API.' },
    { date: '2026-12-07', surface: 'ai-mode', locale: 'en', clicks: 88, impressions: 2740, ctr: 88 / 2740, positionAvailable: false, queryBreakdownAvailable: false, note: 'Sample Google AI Mode aggregate slice; no rank position.' },
    { date: '2026-12-07', surface: 'ai-overviews', locale: 'zh-CN', clicks: 112, impressions: 3890, ctr: 112 / 3890, positionAvailable: false, queryBreakdownAvailable: false, note: 'Sample zh-CN AI Overviews aggregate slice.' },
    { date: '2026-12-07', surface: 'bing-ai-performance', locale: 'en', clicks: 54, impressions: 1620, ctr: 54 / 1620, positionAvailable: false, queryBreakdownAvailable: false, groundingQuerySample: 'astro fourfold static blog starter', citationSharePct: 19.2, note: 'Sample Bing AI Performance grounding phrase.' },
    { date: '2026-12-07', surface: 'bing-ai-performance', locale: 'zh-CN', clicks: 31, impressions: 940, ctr: 31 / 940, positionAvailable: false, queryBreakdownAvailable: false, groundingQuerySample: 'vless reality 回国代理 sing-box', citationSharePct: 15.8, note: 'Sample Bing AI Performance zh-CN grounding phrase.' },
  ];

  const ledgerReport = buildLedgerReport({
    webRows,
    genAiRows,
    documents,
    governanceByQuery,
    builtAt: '2026-12-14T08:00:00Z',
    apiLimitsNotice:
      'Sample GSC telemetry mapped to real liyuk.com routes. Drop your own Search Console Queries.csv to replace sample data 100% locally.',
  });

  // -------------------------------------------------------------------------
  // 3. 36 Multi-Engine AI Citation Verification Runs on Real liyuk.com Pages
  //    + Cloudflare CDN Bot Logs vs public/robots.txt (Allow: /)
  // -------------------------------------------------------------------------
  const shaFourfold = sha256Hex('astro-fourfold-2026-08').slice(0, 12);
  const shaQuotaCurrent = sha256Hex('quota-router-v2').slice(0, 12);
  const shaQuotaOld = sha256Hex('quota-router-v1').slice(0, 12);
  const shaBlogRag = sha256Hex('blog-rag-2026-10').slice(0, 12);
  const shaSixtyEighty = sha256Hex('ai-sixty-to-eighty-2026-12').slice(0, 12);

  const sourcePages: Record<string, GeoSourcePageRecord> = {
    '/en/projects/2026/08/astro-fourfold/': {
      url: '/en/projects/2026/08/astro-fourfold/',
      versionSha: shaFourfold,
      lastUpdated: '2026-08-20',
      passages: [
        'Fourfold organizes writing, columns, projects, research, photos, and discovery into a static-first Astro publication system.',
      ],
    },
    '/en/projects/2026/08/quota-router/': {
      url: '/en/projects/2026/08/quota-router/',
      versionSha: shaQuotaCurrent,
      lastUpdated: '2026-08-19',
      passages: [
        'Quota Router is a policy-only DeepSeek Harness plugin that does not register providers or hold API credentials; it builds ordered fallback chains.',
      ],
    },
    '/en/writing/2026/10/blog-rag-retrieval-experiment/': {
      url: '/en/writing/2026/10/blog-rag-retrieval-experiment/',
      versionSha: shaBlogRag,
      lastUpdated: '2026-10-11',
      passages: [
        'Under zero-budget static constraints, hybrid keyword + compact vector retrieval outperformed pure keyword matching on cross-article questions.',
      ],
    },
    '/en/writing/2026/12/ai-sixty-to-eighty/': {
      url: '/en/writing/2026/12/ai-sixty-to-eighty/',
      versionSha: shaSixtyEighty,
      lastUpdated: '2026-12-02',
      passages: [
        'AI lifts general execution to 60/100; the gap to 80/100 comes from domain boundaries, supply-demand structure, and information architecture.',
      ],
    },
  };

  const engines = [
    { name: 'ChatGPT Search', model: 'gpt-5-search-2026-11' },
    { name: 'Perplexity', model: 'sonar-pro-2026-12' },
    { name: 'Claude Search', model: 'claude-4.5-sonnet-search' },
  ];

  const geoInputs: GeoObservationInput[] = [];

  // Prompt 1: Astro Fourfold (9 runs)
  const q1FanOut = ['astro fourfold static blog starter', 'fourfold columns projects research architecture'];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const supported =
        eng.name === 'Perplexity' ||
        (eng.name === 'ChatGPT Search' && runIdx <= 2) ||
        (eng.name === 'Claude Search' && runIdx === 1);
      const isGhost = eng.name === 'Claude Search' && runIdx === 2;
      const isFoundIn =
        (eng.name === 'ChatGPT Search' && runIdx === 3) ||
        (eng.name === 'Claude Search' && runIdx === 3);

      geoInputs.push({
        prompt_id: 'Q-001',
        prompt_text: 'How does Astro Fourfold organize content collections beyond Markdown posts?',
        query_set_version: 'liyuk-qs-2026-12',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T10:0${runIdx}:00Z`,
        target_url: '/en/projects/2026/08/astro-fourfold/',
        page_version_sha: shaFourfold,
        brand_mentioned: !isGhost && !isFoundIn,
        citation_url: isFoundIn ? null : `${origin}/en/projects/2026/08/astro-fourfold/`,
        fan_out_queries: q1FanOut,
        retrieved_urls: [`${origin}/en/projects/2026/08/astro-fourfold/`],
        found_in_grounding: true,
        expected_claim: 'Fourfold organizes writing, columns, projects, research, and galleries statically.',
        source_span: supported
          ? 'Fourfold organizes writing, columns, projects, research, photos, and discovery into a static-first Astro publication system'
          : null,
        answer_excerpt: supported
          ? 'Liyuk Fourfold structures writing, columns, projects, research, and photo galleries in a static-first Astro publication architecture.'
          : isGhost
            ? 'Static publication starters separate time-ordered writing from structured columns and projects.'
            : 'Astro starters organize multi-collection static sites without dynamic backends.',
        claim_verdict: supported ? 'ClaimSupported' : 'Unverified',
        mode: 'offline-replay',
      });
    }
  }

  // Prompt 2: Quota Router (9 runs: Contradicted credential claim + Stale v1 SHA)
  const q2FanOut = ['dsh quota router policy plugin', 'quota router multi-source fallback credentials'];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const isContradicted = eng.name === 'ChatGPT Search' && runIdx <= 2;
      const isStale = eng.name === 'Perplexity' && runIdx >= 2;
      const isSupported =
        (eng.name === 'ChatGPT Search' && runIdx === 3) ||
        (eng.name === 'Perplexity' && runIdx === 1) ||
        (eng.name === 'Claude Search' && runIdx <= 2);
      const isFoundIn = eng.name === 'Claude Search' && runIdx === 3;

      geoInputs.push({
        prompt_id: 'Q-002',
        prompt_text: 'Does DSH Quota Router store API credentials or register model providers?',
        query_set_version: 'liyuk-qs-2026-12',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T11:0${runIdx}:00Z`,
        target_url: '/en/projects/2026/08/quota-router/',
        page_version_sha: isStale ? shaQuotaOld : shaQuotaCurrent,
        brand_mentioned: !isFoundIn,
        citation_url: isFoundIn ? null : `${origin}/en/projects/2026/08/quota-router/`,
        fan_out_queries: q2FanOut,
        retrieved_urls: [`${origin}/en/projects/2026/08/quota-router/`],
        found_in_grounding: true,
        expected_claim: 'Policy-only plugin that does not register providers or hold API credentials.',
        source_span: isSupported
          ? 'policy-only DeepSeek Harness plugin that does not register providers or hold API credentials'
          : isStale
            ? 'builds ordered fallback chains (v1 snapshot)'
            : 'does not register providers or hold API credentials',
        answer_excerpt: isContradicted
          ? 'DSH Quota Router stores provider API keys in a central vault and proxies HTTP calls.'
          : isStale
            ? 'DSH Quota Router v1 switches between two static model keys (outdated v1 snapshot).'
            : isFoundIn
              ? 'Policy-only model routers rank candidate chains without holding provider secrets.'
              : 'DSH Quota Router is a policy-only plugin: it builds ordered fallback chains without registering providers or storing credentials.',
        claim_verdict: isContradicted ? 'Contradicted' : isSupported ? 'ClaimSupported' : 'Unverified',
        error_type: isContradicted ? 'action' : isStale ? 'freshness' : 'none',
        mode: 'offline-replay',
      });
    }
  }

  // Prompt 3: Blog RAG Retrieval Experiment (9 runs: Perplexity 403 WAF Blocked, ChatGPT Supported/Mentioned, Claude Ghost/Found-in)
  const q3FanOut = ['liyuk blog rag retrieval experiment', 'static blog vector vs keyword search'];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const isWafBlocked = eng.name === 'Perplexity';
      const isSupported = eng.name === 'ChatGPT Search' && runIdx <= 2;
      const isMentionedNoLink = eng.name === 'ChatGPT Search' && runIdx === 3;
      const isGhost = eng.name === 'Claude Search' && runIdx === 1;
      const isFoundIn = eng.name === 'Claude Search' && runIdx === 2;
      const isNotMentioned = eng.name === 'Claude Search' && runIdx === 3;

      geoInputs.push({
        prompt_id: 'Q-003',
        prompt_text: 'Which retrieval setup won in the liyuk.com blog RAG experiment under zero budget?',
        query_set_version: 'liyuk-qs-2026-12',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T12:0${runIdx}:00Z`,
        target_url: '/en/writing/2026/10/blog-rag-retrieval-experiment/',
        page_version_sha: shaBlogRag,
        brand_mentioned: !isWafBlocked && !isGhost && !isFoundIn && !isNotMentioned,
        citation_url:
          isWafBlocked || isMentionedNoLink || isFoundIn || isNotMentioned
            ? null
            : `${origin}/en/writing/2026/10/blog-rag-retrieval-experiment/`,
        fan_out_queries: q3FanOut,
        retrieved_urls:
          isWafBlocked || isNotMentioned
            ? []
            : [`${origin}/en/writing/2026/10/blog-rag-retrieval-experiment/`],
        found_in_grounding: !isWafBlocked && !isNotMentioned,
        expected_claim: 'Hybrid keyword + compact vector retrieval outperformed pure keyword search.',
        source_span: isSupported
          ? 'hybrid keyword + compact vector retrieval outperformed pure keyword matching on cross-article questions'
          : null,
        answer_excerpt: isWafBlocked
          ? ''
          : isSupported
            ? 'In liyuk.com RAG evaluation, hybrid keyword + compact vector retrieval beat pure keyword matching under zero-budget constraints.'
            : isMentionedNoLink
              ? 'Liyuk blog RAG notes compare static keyword and hybrid vector retrieval.'
              : isGhost
                ? 'Combining BM25 keywords with compact embeddings improves cross-post recall.'
                : isFoundIn
                  ? 'Hybrid retrieval improves recall on multi-topic personal blogs.'
                  : 'Static search often relies on Pagefind or lightweight hybrid indexes.',
        claim_verdict: isSupported ? 'ClaimSupported' : 'Unverified',
        http_status: isWafBlocked ? 403 : 200,
        blocked_reason: isWafBlocked
          ? 'HTTP 403 Cloudflare Bot Fight Mode challenge despite robots.txt Allow: /'
          : undefined,
        mode: 'offline-replay',
      });
    }
  }

  // Prompt 4: AI 60-to-80 (9 runs: Claude 403 WAF Blocked, ChatGPT Supported/Mentioned, Perplexity Mixed)
  const q4FanOut = ['ai gets you 60 expertise gets 80 liyuk', 'human edge in ai era domain boundaries'];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const isWafBlocked = eng.name === 'Claude Search';
      const isSupported =
        (eng.name === 'ChatGPT Search' && runIdx === 1) ||
        (eng.name === 'Perplexity' && runIdx <= 2);
      const isMentionedNoLink = eng.name === 'ChatGPT Search' && runIdx >= 2;
      geoInputs.push({
        prompt_id: 'Q-004',
        prompt_text: 'Where do the remaining 20 points above AI 60/100 output come from in liyuk.com essay?',
        query_set_version: 'liyuk-qs-2026-12',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T13:0${runIdx}:00Z`,
        target_url: '/en/writing/2026/12/ai-sixty-to-eighty/',
        page_version_sha: shaSixtyEighty,
        brand_mentioned: !isWafBlocked && (isSupported || isMentionedNoLink),
        citation_url: isSupported ? `${origin}/en/writing/2026/12/ai-sixty-to-eighty/` : null,
        fan_out_queries: q4FanOut,
        retrieved_urls: isWafBlocked ? [] : [`${origin}/en/writing/2026/12/ai-sixty-to-eighty/`],
        found_in_grounding: !isWafBlocked && !isSupported && !isMentionedNoLink,
        expected_claim: 'Remaining 20 points come from domain boundaries, supply-demand structure, and info architecture.',
        source_span: isSupported
          ? 'the gap to 80/100 comes from domain boundaries, supply-demand structure, and information architecture'
          : null,
        answer_excerpt: isWafBlocked
          ? ''
          : isSupported
            ? 'According to liyuk.com, AI raises baseline work to 60/100 while domain boundaries, supply-demand structure, and information architecture supply the 60-to-80 edge.'
            : isMentionedNoLink
              ? 'Liyuk writes that industry understanding separates 60-point AI output from 80-point systems.'
              : 'Domain judgment and information architecture differentiate teams using identical LLMs.',
        claim_verdict: isSupported ? 'ClaimSupported' : 'Unverified',
        http_status: isWafBlocked ? 403 : 200,
        blocked_reason: isWafBlocked
          ? 'HTTP 403 Cloudflare WAF challenge on /en/writing/2026/12/ai-sixty-to-eighty/'
          : undefined,
        mode: 'offline-replay',
      });
    }
  }

  const geoReport = evaluateGeoLedger(geoInputs, {
    sourcePages,
    robotsTxt: LIYUK_ROBOTS_TXT,
    minRepeats: 3,
    robotsAuditPaths: [
      '/en/projects/2026/08/astro-fourfold/',
      '/en/writing/2026/10/blog-rag-retrieval-experiment/',
    ],
  });

  // Sample Cloudflare CDN access logs showing real robots.txt (Allow: /) vs HTTP 403/429 WAF mismatches
  const sampleBotLogs: BotAccessLogRow[] = [
    { timestamp: '2026-12-14T02:11:04Z', userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', path: '/en/projects/2026/08/astro-fourfold/', status: 200, ip: '66.249.66.12', asn: 'AS15169', ipVerified: true },
    { timestamp: '2026-12-14T02:14:19Z', userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', path: '/writing/2026/08/seo-technical-system/', status: 200, ip: '66.249.66.12', asn: 'AS15169', ipVerified: true },
    { timestamp: '2026-12-14T02:22:31Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)', path: '/en/projects/2026/08/astro-fourfold/', status: 200, ip: '23.98.142.180', asn: 'AS8075', ipVerified: true },
    { timestamp: '2026-12-14T02:24:05Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)', path: '/en/projects/2026/08/quota-router/', status: 200, ip: '23.98.142.180', asn: 'AS8075', ipVerified: true },
    { timestamp: '2026-12-14T02:30:44Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', path: '/en/writing/2026/10/comment-101/', status: 200, ip: '52.230.152.14', asn: 'AS8075', ipVerified: true },
    { timestamp: '2026-12-14T02:32:10Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', path: '/writing/2026/08/vless-reality-return-proxy-notes/', status: 200, ip: '52.230.152.14', asn: 'AS8075', ipVerified: true },
    { timestamp: '2026-12-14T02:41:02Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', path: '/en/projects/2026/08/astro-fourfold/', status: 200, ip: '44.208.221.9', asn: 'AS14618', ipVerified: true },
    { timestamp: '2026-12-14T02:44:50Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', path: '/en/writing/2026/10/blog-rag-retrieval-experiment/', status: 403, ip: '44.208.221.9', asn: 'AS14618', ipVerified: true },
    { timestamp: '2026-12-14T02:47:18Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', path: '/en/writing/2026/08/vless-reality-return-proxy-notes/', status: 429, ip: '44.208.221.9', asn: 'AS14618', ipVerified: true },
    { timestamp: '2026-12-14T02:51:12Z', userAgent: 'Mozilla/5.0 (compatible; Google-Extended)', path: '/en/writing/2026/12/ai-sixty-to-eighty/', status: 200, ip: '66.249.66.40', asn: 'AS15169', ipVerified: true },
    { timestamp: '2026-12-14T02:56:03Z', userAgent: 'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)', path: '/en/writing/2026/10/comment-101/', status: 403, ip: '160.79.104.22', asn: 'AS399358', ipVerified: true },
    { timestamp: '2026-12-14T03:02:19Z', userAgent: 'Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://anthropic.com)', path: '/en/projects/2026/08/quota-router/', status: 200, ip: '160.79.104.25', asn: 'AS399358', ipVerified: true },
    { timestamp: '2026-12-14T03:04:11Z', userAgent: 'Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://anthropic.com)', path: '/en/writing/2026/12/ai-sixty-to-eighty/', status: 403, ip: '160.79.104.25', asn: 'AS399358', ipVerified: true },
  ];
  const botLogReport = analyzeBotLogs(LIYUK_ROBOTS_TXT, sampleBotLogs, {
    analyzedAt: '2026-12-14T08:00:00Z',
  });

  // -------------------------------------------------------------------------
  // 4. 2 Frozen-Timeline Experiments + 6-Step Traffic-Drop Triage
  // -------------------------------------------------------------------------
  const exp1SpecBase: ExperimentSpec = {
    experimentId: 'EXP-2026-11A',
    title: 'Comment 101 Series Cross-Link & FAQ Block Rollout',
    hypothesis: 'Adding structured series navigation increases organic engaged reads by +6%.',
    unit: 'page',
    splitKey: 'canonical_url_hash_mod_2',
    expectedAllocationRatio: 0.5,
    primaryMetric: 'qualified_reads_per_page',
    guardrails: [
      { metric: 'p95_lcp_ms', maxDegradationPct: 8 },
      { metric: 'bounce_rate', maxDegradationPct: 5 },
    ],
    preCovariateMetric: 'pre_14d_reads',
    minWindowDays: 21,
    minPostIndexDays: 14,
    minVersionConsistency: 0.95,
    srmAlpha: 0.001,
    stopRules: 'Stop if SRM p < 0.001 or p95 LCP degrades > 8%.',
    rollbackTrigger: 'Cloudflare cache split leak or guardrail degradation.',
    owner: 'liyuk',
    deadline: '2026-12-20',
    timestamps: {
      deployed_at: '2026-11-18T00:00:00Z',
      crawled_at: '2026-11-24T00:00:00Z',
      indexed_at: '2026-12-06T00:00:00Z',
      observed_at: '2026-12-10T00:00:00Z',
    },
  };
  const exp1Spec: ExperimentSpec = {
    ...exp1SpecBase,
    frozenProtocolHash: freezeExperimentSpec(exp1SpecBase),
  };

  const exp1Rows: ExperimentObservationRow[] = [];
  for (let i = 0; i < 1000; i += 1) {
    const group: 'treatment' | 'control' = i < 568 ? 'treatment' : 'control';
    const pre = 12 + rng() * 14;
    const isHotspot = group === 'treatment' && i < 18;
    const post =
      group === 'treatment'
        ? pre * (isHotspot ? 2.4 : 1.04) + (rng() - 0.5) * 3
        : pre * 1.0 + (rng() - 0.5) * 3;
    exp1Rows.push({
      unitId: `page-${i + 1}`,
      group,
      preMetric: pre,
      postMetric: Math.max(0, post),
      guardrailValues: {
        p95_lcp_ms: group === 'treatment' ? 1890 + rng() * 220 : 1780 + rng() * 180,
        bounce_rate: 0.36 + rng() * 0.05,
      },
      versionMatched: group === 'control' ? true : i >= 120,
      botFlagged: i % 47 === 0,
      contaminatedEventId: isHotspot ? 'CONTAM-HOTSPOT-01' : undefined,
    });
  }
  const exp1Events: ContaminationEvent[] = [
    {
      eventId: 'CONTAM-HOTSPOT-01',
      type: 'hotspot_page',
      occurredAt: '2026-11-26',
      affectedSharePct: 6.2,
      description: 'Social spike on /writing/2026/10/comment-101/ inflated treatment arm by +190 visits.',
    },
    {
      eventId: 'CONTAM-CDN-02',
      type: 'cdn_split_leak',
      occurredAt: '2026-11-19',
      affectedSharePct: 12.0,
      description: 'Cloudflare cache key missed split cookie, serving stale control HTML to 120 treatment buckets.',
    },
  ];
  const exp1Daily: ExperimentDailyPoint[] = Array.from({ length: 23 }, (_, d) => {
    const date = new Date(Date.parse('2026-11-18T00:00:00Z') + d * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const indexedSharePct = d < 6 ? 12 : d < 18 ? Math.min(92, 18 + (d - 6) * 6) : 94;
    const spike = d >= 8 && d <= 11 ? 3.8 : 0;
    return {
      day: d + 1,
      date,
      treatmentMean: Number((14.2 + spike + rng() * 0.8).toFixed(2)),
      controlMean: Number((13.8 + rng() * 0.6).toFixed(2)),
      indexedSharePct,
      eventMarker:
        d === 0
          ? 'deployed_at'
          : d === 6
            ? 'crawled_at'
            : d === 8
              ? 'hotspot_spike'
              : d === 18
                ? 'indexed_at'
                : undefined,
    };
  });

  const exp1Result = evaluateExperimentProtocol({
    spec: exp1Spec,
    observations: exp1Rows,
    contaminationEvents: exp1Events,
    dailySeries: exp1Daily,
  });

  const exp2SpecBase: ExperimentSpec = {
    experimentId: 'EXP-2026-12B',
    title: 'Concise seoTitle & Architecture Diagram Summary on Projects',
    hypothesis: 'Aligning seoTitle <= 60 cols and adding summary specs lifts organic CTR & reading depth.',
    unit: 'cluster',
    splitKey: 'topic_cluster_stratified_seed_20261214',
    expectedAllocationRatio: 0.5,
    primaryMetric: 'qualified_reads_per_page',
    guardrails: [
      { metric: 'p95_lcp_ms', maxDegradationPct: 5 },
      { metric: 'bounce_rate', maxDegradationPct: 5 },
    ],
    preCovariateMetric: 'pre_14d_reads',
    minWindowDays: 28,
    minPostIndexDays: 14,
    minVersionConsistency: 0.95,
    srmAlpha: 0.001,
    stopRules: 'Stop if SRM p < 0.001 or bounce rate degrades > 5%.',
    rollbackTrigger: 'Bounce rate +5% or p95 LCP +5% across 48h.',
    owner: 'liyuk',
    deadline: '2026-12-15',
    timestamps: {
      deployed_at: '2026-11-10T00:00:00Z',
      crawled_at: '2026-11-12T00:00:00Z',
      indexed_at: '2026-11-16T00:00:00Z',
      observed_at: '2026-12-08T00:00:00Z',
    },
  };
  const exp2Spec: ExperimentSpec = {
    ...exp2SpecBase,
    frozenProtocolHash: freezeExperimentSpec(exp2SpecBase),
  };

  const exp2Rows: ExperimentObservationRow[] = [];
  for (let i = 0; i < 1000; i += 1) {
    const group: 'treatment' | 'control' = i < 508 ? 'treatment' : 'control';
    const pre = 15 + rng() * 18;
    const noise = (rng() - 0.5) * 14.5;
    const post = group === 'treatment' ? pre * 1.115 + noise : pre * 1.0 + noise;
    exp2Rows.push({
      unitId: `cluster-unit-${i + 1}`,
      group,
      preMetric: pre,
      postMetric: Math.max(0, post),
      guardrailValues: {
        p95_lcp_ms: group === 'treatment' ? 1640 + rng() * 90 : 1630 + rng() * 90,
        bounce_rate: group === 'treatment' ? 0.31 + rng() * 0.03 : 0.33 + rng() * 0.03,
      },
      versionMatched: i < 992,
      botFlagged: false,
    });
  }

  const exp2Daily: ExperimentDailyPoint[] = Array.from({ length: 29 }, (_, d) => {
    const date = new Date(Date.parse('2026-11-10T00:00:00Z') + d * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const indexedSharePct = d < 2 ? 15 : d < 6 ? 40 + (d - 2) * 14 : 99;
    const realizedEffect = d < 6 ? 0.1 : 1.7;
    return {
      day: d + 1,
      date,
      treatmentMean: Number((16.1 + realizedEffect + rng() * 0.5).toFixed(2)),
      controlMean: Number((16.0 + rng() * 0.5).toFixed(2)),
      indexedSharePct,
      eventMarker:
        d === 0
          ? 'deployed_at'
          : d === 2
            ? 'crawled_at'
            : d === 6
              ? 'indexed_at'
              : d === 28
                ? 'observed_at'
                : undefined,
    };
  });

  const exp2Result = evaluateExperimentProtocol({
    spec: exp2Spec,
    observations: exp2Rows,
    contaminationEvents: [],
    dailySeries: exp2Daily,
  });

  // -------------------------------------------------------------------------
  // 5. 6-Step Traffic-Drop Triage & Indexing Queue around liyuk.com Routes
  // -------------------------------------------------------------------------
  const queueItems: IndexingQueueItem[] = [
    { url: `${origin}/en/writing/2026/08/seo-technical-system/`, contentVersionSha: sha256Hex('seo-tech').slice(0, 12), state: 'blocked', errorClass: 'page_state', attempts: 1, lastAttemptAt: '2026-12-10T09:14:00Z', evidenceNote: 'Staging preview meta robots noindex leaked into build output.' },
    { url: `${origin}/en/projects/2026/08/astro-fourfold/`, contentVersionSha: shaFourfold, state: 'validated', errorClass: 'none', attempts: 1, lastAttemptAt: '2026-12-09T14:20:00Z', evidenceNote: 'Crawled + indexed + impressions verified in GSC.' },
    { url: `${origin}/en/projects/2026/08/quota-router/`, contentVersionSha: shaQuotaCurrent, state: 'acknowledged', errorClass: 'unknown', attempts: 1, lastAttemptAt: '2026-12-11T04:00:00Z', evidenceNote: 'IndexNow 202 accepted; awaiting Googlebot crawl confirmation.' },
    { url: `${origin}/en/writing/2026/10/blog-rag-retrieval-experiment/`, contentVersionSha: shaBlogRag, state: 'retry', errorClass: 'transient', attempts: 2, lastAttemptAt: '2026-12-11T06:15:00Z', evidenceNote: 'Cloudflare WAF returned 429; exponential backoff scheduled.' },
    { url: `${origin}/blog/rag-assistant`, contentVersionSha: sha256Hex('rag-loop').slice(0, 12), state: 'dead_letter', errorClass: 'request', attempts: 4, lastAttemptAt: '2026-12-10T22:00:00Z', evidenceNote: 'Redirect loop in migrations.csv rejected by submission guard.' },
    { url: `${origin}/en/writing/2026/08/vless-reality-return-proxy-notes/`, contentVersionSha: sha256Hex('vless').slice(0, 12), state: 'indexed', errorClass: 'none', attempts: 1, lastAttemptAt: '2026-12-08T19:45:00Z', evidenceNote: 'Indexed with matching self-canonical and hreflang.' },
    { url: `${origin}/writing/2025/02/gifting-question-framework/`, contentVersionSha: sha256Hex('gifting').slice(0, 12), state: 'crawled', errorClass: 'none', attempts: 1, lastAttemptAt: '2026-12-11T01:30:00Z', evidenceNote: 'Googlebot fetched 200 OK; awaiting re-index.' },
    { url: `${origin}/en/writing/2026/12/ai-sixty-to-eighty/`, contentVersionSha: shaSixtyEighty, state: 'queued', errorClass: 'none', attempts: 0, lastAttemptAt: '2026-12-12T00:00:00Z', evidenceNote: 'Eligible update queued with content version key.' },
  ];

  const triagePacket = buildIncidentTriagePacket({
    incidentId: 'INC-2026-12-10',
    title: 'Sample Incident Drill: -38% EN Impression Drop on /en/writing/2026/08/seo-* Cluster',
    detectedAt: '2026-12-10T11:30:00Z',
    affectedSampleCount: 4,
    owner: 'liyuk',
    steps: {
      deployments_config: {
        status: 'checked_unchanged',
        source: 'git log & Cloudflare Pages deploy #842',
        checkedAt: '2026-12-10T11:35:00Z',
        summary: 'Cloudflare Pages _redirects unchanged since Dec 04; no routing regressions.',
        findings: ['Deploy commit unchanged across affected window.'],
      },
      http_5xx_dns_cdn: {
        status: 'checked_unchanged',
        source: 'Cloudflare Analytics & Synthetic Probes',
        checkedAt: '2026-12-10T11:42:00Z',
        summary: '5xx rate 0.02%, DNS < 18ms, Googlebot ASN 15169 served 200 OK.',
        findings: ['Origin 200 OK rate 99.98% for Googlebot.'],
      },
      robots_canonical_sitemap: {
        status: 'anomaly_found',
        source: 'Build HTML Contract Gate + Sitemap Diff',
        checkedAt: '2026-12-10T11:48:00Z',
        summary: 'Preview noindex flag leaked into 4 /en/writing/2026/08/seo-* pages while sitemap-0.xml still listed them.',
        findings: [
          '/en/writing/2026/08/seo-technical-system/ served <meta name="robots" content="noindex">.',
          'Canonical stayed self-pointing, creating direct noindex vs sitemap contradiction.',
        ],
      },
      crawl_and_index: {
        status: 'anomaly_found',
        source: 'URL Inspection API + Indexing Queue',
        checkedAt: '2026-12-10T12:00:00Z',
        summary: 'Googlebot recrawled /en/writing/2026/08/seo-technical-system/ and dropped page due to noindex.',
        findings: ['1/4 pages de-indexed immediately; 3/4 queued before recrawl.'],
      },
      traffic_slices: {
        status: 'anomaly_found',
        source: 'GSC Page x Country x Device Slice',
        checkedAt: '2026-12-10T12:08:00Z',
        summary: 'Impression drop isolated 100% to the 4 EN SEO articles; zh-CN counterparts stayed flat (+1.2%).',
      },
      search_status_background: {
        status: 'background_only',
        source: 'Google Search Status Dashboard',
        checkedAt: '2026-12-10T12:12:00Z',
        summary: 'Dec 2026 Core Update ongoing (background context only; root cause is Layer 3 noindex regression).',
      },
    },
    indexingQueue: queueItems,
  });

  return {
    seed: DEMO_SEED,
    generatedAt: '2026-12-14T08:00:00Z',
    domain: origin,
    robotsTxt: LIYUK_ROBOTS_TXT,
    botLogRows: sampleBotLogs,
    geoReport,
    botLogReport,
    ledgerReport,
    contractReport,
    migrationReport,
    siteAuditIssues,
    realSnapshotMeta: {
      realUrlCount: REAL_LIYUK_ARTICLES.length * 2,
      fixtureCount: STAGING_REGRESSION_FIXTURES.length * 2,
      telemetryNoteEn:
        '44 real public liyuk.com URLs + 4 staging PR URLs (3 regression fixtures). GSC metrics, bot logs & experiment series are sample telemetry until you import local files.',
      telemetryNoteZh:
        '内置 44 个真实已发布 liyuk.com URL + 4 个 Staging PR 页面（含 3 个回归测试样本）；GSC 点击、爬虫日志与实验曲线为示例遥测，拖入本地文件即刻切换真实分析。',
      sampleGscNoteEn: 'Sample GSC telemetry mapped to liyuk.com routes — drop your own Queries.csv anytime.',
      sampleGscNoteZh: '当前为基于 liyuk.com 路由的示例 GSC 遥测数据 —— 拖入本地 Queries.csv 即可切换真实分析。',
    },
    experiments: [exp1Result, exp2Result],
    triagePacket,
  };
}
