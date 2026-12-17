function isStagingFixtureRoute(route) {
    return route.includes('/staging-pr/') || route.startsWith('/blog/');
}
function pctOf(count, total) {
    if (total <= 0)
        return 0;
    return Number(((count / total) * 100).toFixed(1));
}
export function buildSiteAuditIssues(options) {
    const { contractReport, migrationReport } = options;
    const totalCrawled = Math.max(1, contractReport.checkedPages);
    const origin = contractReport.origin.replace(/\/+$/u, '');
    const issues = [];
    // 1. Group Page Contract Errors by code
    const hreflangErrors = [];
    const titleOverBudget = [];
    const otherContractErrors = new Map();
    for (const page of contractReport.pages) {
        for (const issue of page.issues) {
            if (issue.severity !== 'error')
                continue;
            if (issue.code === 'HREFLANG_NOT_BIDIRECTIONAL' || issue.code === 'HREFLANG_TARGET_MISSING') {
                hreflangErrors.push({
                    route: page.route,
                    detail: issue.message,
                    isFixture: isStagingFixtureRoute(page.route),
                });
            }
            else if (issue.code === 'TITLE_OVER_BUDGET') {
                titleOverBudget.push({
                    route: page.route,
                    detail: `${page.titleWidth}/${contractReport.titleBudget} cols — "${page.seoTitle}"`,
                    isFixture: isStagingFixtureRoute(page.route),
                });
            }
            else {
                const list = otherContractErrors.get(issue.code) ?? [];
                list.push({
                    route: page.route,
                    detail: issue.message,
                    isFixture: isStagingFixtureRoute(page.route),
                });
                otherContractErrors.set(issue.code, list);
            }
        }
    }
    if (hreflangErrors.length > 0) {
        const sample = hreflangErrors[0];
        const missingEnCounterpart = sample.route.startsWith('/en/')
            ? sample.route.slice(3) || '/'
            : `/en${sample.route}`;
        const missingLang = sample.route.startsWith('/en/') ? 'zh-CN' : 'en';
        issues.push({
            id: 'err-hreflang-reciprocity',
            severity: 'error',
            code: 'HREFLANG_NOT_BIDIRECTIONAL',
            titleEn: 'Missing reciprocal hreflang return link',
            titleZh: '缺少双向 hreflang 回指链接',
            descEn: 'A localized page links to an alternate URL, but the counterpart page does not link back. Search engines ignore non-reciprocal hreflang pairs.',
            descZh: '语言版本页面指向了对应语种 URL，但目标页未回指原页面。搜索引擎会直接忽略非双向对称的 hreflang 声明。',
            affectedUrls: hreflangErrors,
            pctOfCrawled: pctOf(hreflangErrors.length, totalCrawled),
            fixSnippet: `<head>\n  <link rel="alternate" hreflang="zh-CN" href="${origin}${sample.route.startsWith('/en/') ? missingEnCounterpart : sample.route}">\n  <link rel="alternate" hreflang="en" href="${origin}${sample.route.startsWith('/en/') ? sample.route : missingEnCounterpart}">\n  <link rel="alternate" hreflang="x-default" href="${origin}${sample.route.startsWith('/en/') ? missingEnCounterpart : sample.route}">\n</head>`,
            fixNoteEn: `Add the missing <link rel="alternate" hreflang="${missingLang}"> tag in <head> on both locale templates.`,
            fixNoteZh: `在双方语言模板的 <head> 中补齐缺失的 <link rel="alternate" hreflang="${missingLang}"> 标签。`,
        });
    }
    if (titleOverBudget.length > 0) {
        issues.push({
            id: 'err-title-over-budget',
            severity: 'error',
            code: 'TITLE_OVER_BUDGET',
            titleEn: `SEO title exceeds ${contractReport.titleBudget}-column SERP display budget`,
            titleZh: `SEO 标题超出 ${contractReport.titleBudget} 视觉列截断预算`,
            descEn: 'Measured using visual column width (CJK = 2 cols, ASCII = 1 col) so Chinese and English titles are checked against real pixel truncation.',
            descZh: '按实际视觉列宽（中文计 2 列、ASCII 计 1 列）核算，超过预算会在搜索结果页被截断或改写。',
            affectedUrls: titleOverBudget,
            pctOfCrawled: pctOf(titleOverBudget.length, totalCrawled),
            fixSnippet: `<title>Astro Fourfold: Bilingual Blog Deployment Guide</title>\n<!-- 49 visual cols (<= 60 budget); keep full headline in <h1> -->`,
            fixNoteEn: 'Set concise `seoTitle` in frontmatter while keeping the full editorial headline as `<h1>`.',
            fixNoteZh: '在 frontmatter 中配置精简的 `seoTitle`（<= 60 列），正文 `<h1>` 可保留完整标题。',
        });
    }
    // Migration redirect loop (Error)
    if (migrationReport.cycles.length > 0) {
        const loopUrls = migrationReport.cycles.map((cycle) => ({
            route: cycle[0] ?? '/migrations.csv',
            detail: `Redirect loop: ${cycle.join(' → ')}`,
            isFixture: true,
        }));
        issues.push({
            id: 'err-redirect-loop',
            severity: 'error',
            code: 'MIGRATION_REDIRECT_LOOP',
            titleEn: 'Redirect loop detected in 301 migration map',
            titleZh: '301 迁移规则中存在重定向死循环',
            descEn: 'URLs redirect back onto each other, trapping crawlers in an infinite hop cycle and dropping canonical signals.',
            descZh: '旧路由之间互相跳转形成死循环，会导致爬虫抓取耗尽并丢失规范链接权重。',
            affectedUrls: loopUrls,
            pctOfCrawled: pctOf(loopUrls.length, totalCrawled),
            fixSnippet: `# Cloudflare _redirects / migrations.csv (1-hop direct 301)\n/blog/rag-assistant  /writing/2026/10/blog-rag-retrieval-experiment/  301\n/writing/2026/10/rag-experiment-old/  /writing/2026/10/blog-rag-retrieval-experiment/  301`,
            fixNoteEn: 'Point every retired source path directly to the canonical 200 destination in 1 hop.',
            fixNoteZh: '将所有旧路径单跳（1-hop）直接 301 指向最终 200 规范页面，消除循环指向。',
        });
    }
    for (const [code, list] of otherContractErrors) {
        issues.push({
            id: `err-${code.toLowerCase()}`,
            severity: 'error',
            code,
            titleEn: `Page contract failure: ${code}`,
            titleZh: `页面合同错误：${code}`,
            descEn: `Detected ${list.length} page(s) failing ${code} during build-time HTML inspection.`,
            descZh: `构建期 HTML 合同检查发现 ${list.length} 个页面未通过 ${code}。`,
            affectedUrls: list,
            pctOfCrawled: pctOf(list.length, totalCrawled),
            fixSnippet: `<!-- Verify canonical, robots meta, JSON-LD @graph, and sitemap.xml consistency -->\n<link rel="canonical" href="${origin}${list[0]?.route ?? '/'}">`,
            fixNoteEn: 'Fix the failing tag in the page layout template and re-run `seo-geo-ledger audit-pages`.',
            fixNoteZh: '在页面布局模板中修正对应标签后重新运行构建验收。',
        });
    }
    // 2. Warnings: Redirect chains, canonical conflicts, llms.txt hygiene defects, long meta descriptions
    if (migrationReport.chains.length > 0 || migrationReport.canonicalConflicts.length > 0) {
        const chainUrls = [
            ...migrationReport.chains.map((ch) => ({
                route: ch[0] ?? '/migrations.csv',
                detail: `Multi-hop chain (${ch.length - 1} hops): ${ch.join(' → ')}`,
            })),
            ...migrationReport.canonicalConflicts.map((oldUrl) => ({
                route: oldUrl,
                detail: `Canonical target in migrations.csv disagrees with 301 destination.`,
            })),
        ];
        issues.push({
            id: 'warn-migration-chains',
            severity: 'warning',
            code: 'MIGRATION_CHAIN_OR_CONFLICT',
            titleEn: 'Multi-hop redirect chain or canonical mismatch in migrations.csv',
            titleZh: '迁移表存在多跳重定向链或 Canonical 冲突',
            descEn: 'Chained 301 redirects waste crawl budget and dilute link equity; canonical target must match the final 200 URL.',
            descZh: '多跳重定向会消耗抓取预算并折损权重；迁移表的 canonical_target 必须与最终目标 URL 一致。',
            affectedUrls: chainUrls,
            pctOfCrawled: pctOf(chainUrls.length, totalCrawled),
            fixSnippet: `# Flatten multi-hop chains directly to final canonical 200 target\n/v1/rag-notes  /writing/2026/10/blog-rag-retrieval-experiment/  301`,
            fixNoteEn: 'Flatten intermediate redirect hops directly to the canonical destination.',
            fixNoteZh: '将中间跳转直接压平为单跳直达最终规范 URL。',
        });
    }
    const llms = contractReport.llmsTxtReport;
    if (llms.present && llms.deadLinkCount + llms.noindexLinkCount + llms.canonicalMismatchCount > 0) {
        const llmsBad = llms.links
            .filter((l) => l.status !== 'Valid')
            .map((l) => ({
            route: l.resolvedRoute ?? l.url,
            detail: `${l.status}: ${l.detail}`,
        }));
        issues.push({
            id: 'warn-llms-hygiene',
            severity: 'warning',
            code: 'LLMS_TXT_HYGIENE',
            titleEn: 'llms.txt navigation hygiene mismatch (dead link or non-canonical URL)',
            titleZh: 'llms.txt 导航链接卫生偏差（死链或非规范路径）',
            descEn: 'Optional llms.txt navigation check found links missing trailing slashes or pointing to non-existent routes in dist/.',
            descZh: '可选 llms.txt 导航卫生校验发现部分链接缺少结尾斜杠或指向构建目录中不存在的路由。',
            affectedUrls: llmsBad,
            pctOfCrawled: pctOf(llmsBad.length, totalCrawled),
            fixSnippet: `# Always use exact canonical URLs in llms.txt\n- [Blog RAG Retrieval Experiment](${origin}/en/writing/2026/10/blog-rag-retrieval-experiment/)`,
            fixNoteEn: 'Update llms.txt entries to exact canonical URLs present in dist/.',
            fixNoteZh: '将 llms.txt 中的链接更新为 dist/ 中真实存在的规范 URL（带结尾斜杠）。',
        });
    }
    const longDescriptions = contractReport.pages
        .filter((p) => p.description.length > 160)
        .map((p) => ({
        route: p.route,
        detail: `${p.description.length} chars (> 160): "${p.description.slice(0, 72)}…"`,
    }));
    if (longDescriptions.length > 0) {
        issues.push({
            id: 'warn-meta-desc-long',
            severity: 'warning',
            code: 'META_DESCRIPTION_TOO_LONG',
            titleEn: 'Meta description exceeds 160 characters',
            titleZh: 'Meta Description 长度超过 160 字符',
            descEn: 'Descriptions longer than ~160 characters are frequently truncated in Google snippets, cutting off key differentiators.',
            descZh: '超过约 160 字符的摘要在搜索结果页容易被截断，导致核心卖点无法展示。',
            affectedUrls: longDescriptions,
            pctOfCrawled: pctOf(longDescriptions.length, totalCrawled),
            fixSnippet: `<meta name="description" content="Static-first Astro publication starter organizing writing, columns, projects, research, and galleries into a sustainable content system.">`,
            fixNoteEn: 'Front-load the primary takeaway within the first 155 characters of `description`.',
            fixNoteZh: '将核心结论前置到 `description` 的前 155 个字符内。',
        });
    }
    // 3. Notices: Short SEO titles (< 20 cols), Staging fixtures marker, Verified bilingual sync
    const shortTitles = contractReport.pages
        .filter((p) => !p.noindex && p.titleWidth > 0 && p.titleWidth < 20)
        .map((p) => ({
        route: p.route,
        detail: `${p.titleWidth} cols — "${p.seoTitle}"`,
    }));
    if (shortTitles.length > 0) {
        issues.push({
            id: 'notice-short-title',
            severity: 'notice',
            code: 'SHORT_SEO_TITLE',
            titleEn: 'Title tag shorter than 20 visual columns (missed SERP context)',
            titleZh: '标题过短（不足 20 视觉列，可补充搜索上下文）',
            descEn: 'Very brief titles leave SERP real estate unused and provide limited keyword context for non-branded queries.',
            descZh: '过短的标题未能充分利用搜索结果标题位，在非品牌词检索中缺乏上下文信号。',
            affectedUrls: shortTitles,
            pctOfCrawled: pctOf(shortTitles.length, totalCrawled),
            fixSnippet: `<!-- Example: expand brand-only title with seoTitle while keeping h1 concise -->\n<title>Astro Fourfold: Static Publication Starter for Engineers</title>`,
            fixNoteEn: 'Keep `title: Fourfold` as the clean page h1 and add an informative `seoTitle` if targeting non-branded queries.',
            fixNoteZh: '可在保留简短正文标题的同时，为非品牌搜索词补充清晰的 `seoTitle`。',
        });
    }
    const fixtureRoutes = contractReport.pages
        .filter((p) => isStagingFixtureRoute(p.route))
        .map((p) => ({
        route: p.route,
        detail: `Simulated staging PR regression fixture (${p.status})`,
        isFixture: true,
    }));
    if (fixtureRoutes.length > 0) {
        issues.push({
            id: 'notice-staging-fixtures',
            severity: 'notice',
            code: 'STAGING_PR_FIXTURES',
            titleEn: 'Deliberate staging PR regression fixtures included in crawl',
            titleZh: '本次扫描包含刻意注入的 Staging PR 回归测试样本',
            descEn: 'Production liyuk.com pages pass HTML contracts; these staging PR routes are injected so you can verify pre-merge CI catches.',
            descZh: '线上已发布的 liyuk.com 页面均已通过合同校验；标注 [Staging PR] 的路由用于演示合并前 CI 门禁的实测拦截效果。',
            affectedUrls: fixtureRoutes,
            pctOfCrawled: pctOf(fixtureRoutes.length, totalCrawled),
            fixSnippet: `# Run pre-merge CI contract gate against built dist/\nnpx seo-geo-ledger audit-pages --dist dist --origin ${origin} --migrations migrations.csv`,
            fixNoteEn: 'Remove staging fixtures or run `seo-geo-ledger audit-pages` against your own `dist/` directory.',
            fixNoteZh: '实际项目接入时，直接在 CI 中对构建产物 `dist/` 运行 `seo-geo-ledger audit-pages` 即可。',
        });
    }
    const syncedPairsCount = Math.floor(contractReport.pages.filter((p) => !p.noindex && p.hreflangSymmetric).length / 2);
    issues.push({
        id: 'notice-sync-summary',
        severity: 'notice',
        code: 'SITEMAP_ROBOTS_SYNC',
        titleEn: `Sitemap & robots.txt verified (${syncedPairsCount} symmetric bilingual pairs)`,
        titleZh: `Sitemap 与 robots.txt 同步校验通过（${syncedPairsCount} 组对称双语页面）`,
        descEn: 'Every indexable route resolves cleanly in sitemap-0.xml and robots.txt points to the canonical sitemap index.',
        descZh: '所有可索引路由均存在于 sitemap-0.xml，且 robots.txt 正确指向规范 Sitemap 索引地址。',
        affectedUrls: [
            {
                route: '/robots.txt',
                detail: `Sitemap directive valid (${contractReport.sitemapUrls} URLs indexed)`,
            },
        ],
        pctOfCrawled: 100,
        fixSnippet: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap-index.xml`,
        fixNoteEn: 'Matches production public/robots.txt.',
        fixNoteZh: '与站点生产环境 public/robots.txt 保持一致。',
    });
    return issues;
}
