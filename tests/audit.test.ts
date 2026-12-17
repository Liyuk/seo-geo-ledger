import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  auditMigrationRules,
  auditPages,
  auditSingleHtmlString,
  auditSitemapXmlString,
  buildSiteAuditIssues,
  parseMigrationCsv,
  readImageSize,
  verifyLiveMigrationHops,
  visualWidth,
} from '../src/audit/index.ts';

function minimalPng(w: number, h: number): Buffer {
  const buf = Buffer.alloc(33);
  buf.writeUInt32BE(0x89504e47, 0);
  buf.writeUInt32BE(0x0d0a1a0a, 4);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'latin1');
  buf.writeUInt32BE(w, 16);
  buf.writeUInt32BE(h, 20);
  return buf;
}

test('visualWidth counts CJK as 2 columns and ASCII as 1', () => {
  assert.equal(visualWidth('SEO Guide'), 9);
  assert.equal(visualWidth('技术 SEO 指南'), 13); // 4*2 + 5 = 13
});

test('readImageSize parses PNG header dimensions accurately', () => {
  const dims = readImageSize(minimalPng(1200, 630));
  assert.deepEqual(dims, { width: 1200, height: 630 });
});

test('auditPages catches non-bidirectional hreflang, over-budget title, empty shell, and noindex-in-sitemap on arbitrary origin', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'sgl-audit-test-'));
  const origin = 'https://custom-docs.test';
  try {
    await mkdir(path.join(tmp, 'en', 'good'), { recursive: true });
    await mkdir(path.join(tmp, 'good'), { recursive: true });
    await mkdir(path.join(tmp, 'bad-shell'), { recursive: true });
    await mkdir(path.join(tmp, 'secret'), { recursive: true });
    await mkdir(path.join(tmp, 'og'), { recursive: true });
    await writeFile(path.join(tmp, 'og', 'card.png'), minimalPng(1200, 630));

    const makeHtml = (opts: {
      lang: string;
      title: string;
      route: string;
      alts: Record<string, string>;
      noindex?: boolean;
      emptyBody?: boolean;
    }) => `<!doctype html>
<html lang="${opts.lang}">
<head>
  <title>${opts.title}</title>
  <meta name="description" content="Valid description text for testing.">
  ${opts.noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow">'}
  <link rel="canonical" href="${origin}${opts.route}">
  ${Object.entries(opts.alts)
    .map(([hl, href]) => `<link rel="alternate" hreflang="${hl}" href="${href}">`)
    .join('\n')}
  <meta property="og:type" content="article">
  <meta property="og:title" content="${opts.title}">
  <meta property="og:description" content="Valid description text for testing.">
  <meta property="og:url" content="${origin}${opts.route}">
  <meta property="og:image" content="${origin}/og/card.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${origin}/#site` },
      { '@type': 'WebPage', '@id': `${origin}${opts.route}#page`, url: `${origin}${opts.route}`, inLanguage: opts.lang },
      { '@type': 'Article', '@id': `${origin}${opts.route}#art`, url: `${origin}${opts.route}`, inLanguage: opts.lang, datePublished: '2026-12-01' },
    ],
  })}</script>
</head>
<body>
  <main>
    ${opts.emptyBody ? '<div id="root"></div>' : '<h1>Valid Heading</h1><p>Server-rendered readable documentation body with concrete verifiable examples.</p>'}
  </main>
</body>
</html>`;

    await writeFile(
      path.join(tmp, 'good', 'index.html'),
      makeHtml({
        lang: 'zh-CN',
        title: '稳定文档页',
        route: '/good/',
        alts: { 'zh-CN': `${origin}/good/`, en: `${origin}/en/good/`, 'x-default': `${origin}/good/` },
      }),
    );

    // Asymmetric hreflang: missing zh-CN back-link!
    await writeFile(
      path.join(tmp, 'en', 'good', 'index.html'),
      makeHtml({
        lang: 'en',
        title: 'Good Page EN',
        route: '/en/good/',
        alts: { en: `${origin}/en/good/` },
      }),
    );

    // Over-budget title + empty JS shell + missing h1
    await writeFile(
      path.join(tmp, 'bad-shell', 'index.html'),
      makeHtml({
        lang: 'en',
        title: 'This is a way too long SEO title exceeding sixty visual columns easily',
        route: '/bad-shell/',
        alts: {},
        emptyBody: true,
      }),
    );

    // Noindex page leaked into sitemap
    await writeFile(
      path.join(tmp, 'secret', 'index.html'),
      makeHtml({
        lang: 'en',
        title: 'Secret Noindex Page',
        route: '/secret/',
        alts: {},
        noindex: true,
      }),
    );

    await writeFile(
      path.join(tmp, 'sitemap.xml'),
      `<urlset><url><loc>${origin}/good/</loc></url><url><loc>${origin}/en/good/</loc></url><url><loc>${origin}/bad-shell/</loc></url><url><loc>${origin}/secret/</loc></url></urlset>`,
    );
    await writeFile(path.join(tmp, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);

    const report = await auditPages({ distDir: tmp, origin, titleBudget: 60 });
    assert.equal(report.checkedPages, 4);
    assert.equal(report.failCount, 3); // /good/ fails hreflang symmetry back from /en/good/, /bad-shell/ fails 3 rules, /secret/ fails noindex-in-sitemap
    const codes = new Set(report.errors.map((e) => e.code));
    assert.ok(codes.has('HREFLANG_NOT_BIDIRECTIONAL'));
    assert.ok(codes.has('TITLE_OVER_BUDGET'));
    assert.ok(codes.has('EMPTY_JS_SHELL'));
    assert.ok(codes.has('NOINDEX_IN_SITEMAP'));
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('auditMigrationRules catches redirect chains, cycles, canonical conflicts, and computes Mapping Coverage', async () => {
  const csv = [
    'old_url,new_url,action,reason,canonical_target,owner,test_case,rollback_note',
    '/old-a,/new-a,redirect_301,Clean move,/new-a,eng,curl 301,revert rule',
    '/chain-1,/chain-2,redirect_301,Leftover hop,/chain-2,eng,pending,flatten',
    '/chain-2,/new-a,redirect_301,Final target,/new-a,eng,curl 301,revert',
    '/loop-a,/loop-b,redirect_301,Loop 1,/loop-b,eng,test,revert',
    '/loop-b,/loop-a,redirect_301,Loop 2,/loop-a,eng,test,revert',
    '/bad-canon,/new-b,redirect_301,Moved,/wrong-canon,eng,test,revert',
  ].join('\n');

  const rules = parseMigrationCsv(csv);
  const report = auditMigrationRules(rules);

  assert.equal(report.totalOldUrls, 6);
  assert.ok(report.chains.length >= 1);
  assert.ok(report.cycles.length >= 1);
  assert.deepEqual(report.canonicalConflicts, ['/bad-canon']);
  assert.equal(report.passedActions, 2); // /old-a and /chain-2
  assert.ok(report.mappingCoverage < 0.5);

  // Mock live 1-hop verification
  const live = await verifyLiveMigrationHops(
    [rules[0]!],
    'https://custom-docs.test',
    async () =>
      new Response(null, {
        status: 301,
        headers: { location: 'https://custom-docs.test/new-a' },
      }),
  );
  assert.equal(live[0]?.passed, true);
});

test('auditPages validates optional llms.txt for dist existence, noindex exclusion, and canonical match', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'sgl-llms-test-'));
  const origin = 'https://llms-hygiene.test';
  try {
    await mkdir(path.join(tmp, 'guide'), { recursive: true });
    await mkdir(path.join(tmp, 'secret'), { recursive: true });
    await mkdir(path.join(tmp, 'og'), { recursive: true });
    await writeFile(path.join(tmp, 'og', 'card.png'), minimalPng(1200, 630));

    const makePage = (route: string, noindex = false) => `<!doctype html>
<html lang="en">
<head>
  <title>Guide Page</title>
  <meta name="description" content="Navigation hygiene test page.">
  <meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}">
  <link rel="canonical" href="${origin}${route}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="Guide Page">
  <meta property="og:description" content="Navigation hygiene test page.">
  <meta property="og:url" content="${origin}${route}">
  <meta property="og:image" content="${origin}/og/card.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${origin}/#site` },
      { '@type': 'WebPage', '@id': `${origin}${route}#page`, url: `${origin}${route}`, inLanguage: 'en' },
      { '@type': 'Article', '@id': `${origin}${route}#art`, url: `${origin}${route}`, inLanguage: 'en', datePublished: '2026-12-01' },
    ],
  })}</script>
</head>
<body><main><h1>Guide</h1><p>Server rendered body text for navigation hygiene validation.</p></main></body>
</html>`;

    await writeFile(path.join(tmp, 'guide', 'index.html'), makePage('/guide/', false));
    await writeFile(path.join(tmp, 'secret', 'index.html'), makePage('/secret/', true));
    await writeFile(path.join(tmp, 'sitemap.xml'), `<urlset><url><loc>${origin}/guide/</loc></url></urlset>`);
    await writeFile(path.join(tmp, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);

    await writeFile(
      path.join(tmp, 'llms.txt'),
      [
        `# Docs Index`,
        `- [Valid Guide](${origin}/guide/)`,
        `- [Non-Canonical Missing Slash](${origin}/guide)`,
        `- [Secret Noindex](${origin}/secret/)`,
        `- [Dead Route](${origin}/missing-page/)`,
      ].join('\n'),
    );

    const report = await auditPages({ distDir: tmp, origin });
    assert.equal(report.llmsTxtPresent, true);
    assert.equal(report.llmsTxtReport.present, true);
    assert.match(report.llmsTxtReport.navigationHygieneNotice, /navigation hygiene/i);
    assert.match(report.llmsTxtReport.navigationHygieneNotice, /never.*citation guarantee/i);
    assert.equal(report.llmsTxtReport.totalLinks, 4);
    assert.equal(report.llmsTxtReport.validCount, 1);
    assert.equal(report.llmsTxtReport.canonicalMismatchCount, 1);
    assert.equal(report.llmsTxtReport.noindexLinkCount, 1);
    assert.equal(report.llmsTxtReport.deadLinkCount, 1);

    const errCodes = new Set(report.errors.map((e) => e.code));
    assert.ok(errCodes.has('LLMS_CANONICAL_MISMATCH'));
    assert.ok(errCodes.has('LLMS_NOINDEX_LINK'));
    assert.ok(errCodes.has('LLMS_DEAD_LINK'));
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('auditSingleHtmlString and auditSitemapXmlString detect title width, asymmetric hreflang, and foreign sitemap URLs', () => {
  const htmlRes = auditSingleHtmlString({
    html: '<!doctype html><html lang="en"><head><title>Staging PR: Astro Fourfold Static Blog Deployment & SEO Guide (2026)</title><meta name="description" content="Short summary."><link rel="canonical" href="https://liyuk.com/en/test/"><link rel="alternate" hreflang="en" href="https://liyuk.com/en/test/"></head><body><main><h1>Test</h1><p>Readable SSR body copy that exceeds minimum character threshold.</p></main></body></html>',
    origin: 'https://liyuk.com',
  });
  assert.equal(htmlRes.record.titleWidth, 68);
  assert.equal(htmlRes.record.status, 'Fail');
  assert.ok(htmlRes.record.issues.some((i) => i.code === 'TITLE_OVER_BUDGET'));
  assert.ok(htmlRes.record.issues.some((i) => i.code === 'HREFLANG_ASYMMETRIC'));
  assert.ok(htmlRes.fixSnippets.some((f) => f.code === 'HREFLANG_ASYMMETRIC'));

  const smRes = auditSitemapXmlString({
    xml: '<urlset><url><loc>https://liyuk.com/a/</loc></url><url><loc>https://liyuk.com/a/</loc></url><url><loc>https://other.example/b/</loc></url></urlset>',
    origin: 'https://liyuk.com',
    knownRoutes: new Set(['/a/']),
  });
  assert.equal(smRes.validOriginUrls, 1);
  assert.equal(smRes.duplicateUrls.length, 1);
  assert.equal(smRes.foreignOriginUrls.length, 1);
});

test('buildSiteAuditIssues groups errors, warnings, and notices with actionable fix snippets', () => {
  const migReport = auditMigrationRules(
    parseMigrationCsv([
      'old_url,new_url,action,reason,canonical_target,owner,test_case,rollback_note',
      '/a,/b,redirect_301,loop 1,/b,eng,test,revert',
      '/b,/a,redirect_301,loop 2,/a,eng,test,revert',
    ].join('\n')),
  );
  const issues = buildSiteAuditIssues({
    contractReport: {
      origin: 'https://liyuk.com',
      distDir: 'dist',
      titleBudget: 60,
      checkedPages: 2,
      indexablePages: 2,
      noindexPages: 0,
      passCount: 1,
      failCount: 1,
      sitemapUrls: 2,
      robotsTxtPresent: true,
      robotsSitemapValid: true,
      llmsTxtPresent: false,
      llmsTxtReport: {
        present: false,
        navigationHygieneNotice: '',
        totalLinks: 0,
        validCount: 0,
        deadLinkCount: 0,
        noindexLinkCount: 0,
        canonicalMismatchCount: 0,
        foreignLinkCount: 0,
        links: [],
      },
      pages: [
        {
          route: '/short/',
          file: 'dist/short/index.html',
          locale: 'en',
          lang: 'en',
          title: 'Fourfold',
          seoTitle: 'Fourfold',
          titleWidth: 8,
          titleWithinBudget: true,
          description: 'A'.repeat(175),
          canonical: 'https://liyuk.com/short/',
          canonicalValid: true,
          noindex: false,
          inSitemap: true,
          h1Count: 1,
          h1Text: 'Fourfold',
          ssrBodyChars: 200,
          ssrReadable: true,
          soft404Suspected: false,
          hreflangAlternates: {},
          hreflangSymmetric: true,
          jsonLdTypes: ['WebSite', 'WebPage'],
          jsonLdValid: true,
          ogComplete: true,
          ogImage: '',
          ogImageDims: null,
          status: 'Pass',
          issues: [],
        },
      ],
      errors: [],
      warnings: [],
    },
    migrationReport: migReport,
  });

  assert.ok(issues.some((i) => i.code === 'MIGRATION_REDIRECT_LOOP' && i.severity === 'error'));
  assert.ok(issues.some((i) => i.code === 'META_DESCRIPTION_TOO_LONG' && i.severity === 'warning'));
  assert.ok(issues.some((i) => i.code === 'SHORT_SEO_TITLE' && i.severity === 'notice'));
});
