export const LLMS_NAVIGATION_HYGIENE_NOTICE = 'Optional llms.txt navigation hygiene audit only — verifies linked URLs exist in built dist/, are not noindex, and match canonical URLs. Never treated as an AI citation guarantee.';
export function normalizeRoutePath(value, origin) {
    const url = new URL(value, origin);
    return url.pathname.endsWith('/') || url.pathname.includes('.')
        ? url.pathname
        : `${url.pathname}/`;
}
export function extractLlmsLinks(text) {
    const found = [];
    const seen = new Set();
    const add = (raw) => {
        const clean = raw.trim().replace(/[.,;]+$/u, '');
        if (clean && !seen.has(clean)) {
            seen.add(clean);
            found.push(clean);
        }
    };
    for (const match of text.matchAll(/\[[^\]]+\]\(([^)\s]+)\)/gu)) {
        if (match[1])
            add(match[1]);
    }
    for (const match of text.matchAll(/https?:\/\/[^\s)>\]]+/gu)) {
        add(match[0]);
    }
    return found;
}
export function emptyLlmsReport(present = false) {
    return {
        present,
        navigationHygieneNotice: LLMS_NAVIGATION_HYGIENE_NOTICE,
        totalLinks: 0,
        validCount: 0,
        deadLinkCount: 0,
        noindexLinkCount: 0,
        canonicalMismatchCount: 0,
        foreignLinkCount: 0,
        links: [],
    };
}
export function evaluateLlmsTxtAgainstPages(options) {
    const origin = options.origin.replace(/\/+$/u, '');
    const pageMap = new Map();
    for (const page of options.pages) {
        pageMap.set(page.route, page);
    }
    const llmsLinks = [];
    const issues = [];
    for (const rawUrl of extractLlmsLinks(options.llmsTxt)) {
        let parsed;
        try {
            parsed = new URL(rawUrl, origin);
        }
        catch {
            issues.push({
                severity: 'warning',
                code: 'LLMS_INVALID_URL',
                route: '/llms.txt',
                message: `Invalid URL in llms.txt: ${rawUrl}`,
            });
            llmsLinks.push({
                url: rawUrl,
                resolvedRoute: null,
                existsInDist: false,
                noindex: false,
                canonicalUrl: null,
                matchesCanonical: false,
                foreignOrigin: false,
                status: 'InvalidUrl',
                detail: `Invalid URL syntax in llms.txt: ${rawUrl}`,
            });
            continue;
        }
        if (parsed.origin !== origin) {
            issues.push({
                severity: 'warning',
                code: 'LLMS_FOREIGN_URL',
                route: '/llms.txt',
                message: `llms.txt links outside origin: ${rawUrl}`,
            });
            llmsLinks.push({
                url: rawUrl,
                resolvedRoute: null,
                existsInDist: false,
                noindex: false,
                canonicalUrl: null,
                matchesCanonical: false,
                foreignOrigin: true,
                status: 'ForeignOrigin',
                detail: `External origin link (${parsed.origin}) outside ${origin}.`,
            });
            continue;
        }
        const route = normalizeRoutePath(parsed.pathname, origin);
        const isMetaFile = parsed.pathname === '/llms.txt' ||
            parsed.pathname === '/robots.txt' ||
            parsed.pathname.endsWith('.xml') ||
            parsed.pathname.endsWith('.md') ||
            parsed.pathname.endsWith('.txt');
        if (isMetaFile) {
            const metaExists = options.existingMetaPaths
                ? options.existingMetaPaths.has(parsed.pathname)
                : parsed.pathname === '/llms.txt' || parsed.pathname === '/robots.txt';
            if (!metaExists) {
                issues.push({
                    severity: 'error',
                    code: 'LLMS_DEAD_LINK',
                    route: '/llms.txt',
                    message: `llms.txt links to missing meta/text file in dist: ${rawUrl}`,
                });
                llmsLinks.push({
                    url: rawUrl,
                    resolvedRoute: parsed.pathname,
                    existsInDist: false,
                    noindex: false,
                    canonicalUrl: null,
                    matchesCanonical: false,
                    foreignOrigin: false,
                    status: 'DeadLink',
                    detail: `Target file ${parsed.pathname} missing from built dist/.`,
                });
            }
            else {
                llmsLinks.push({
                    url: rawUrl,
                    resolvedRoute: parsed.pathname,
                    existsInDist: true,
                    noindex: false,
                    canonicalUrl: `${origin}${parsed.pathname}`,
                    matchesCanonical: true,
                    foreignOrigin: false,
                    status: 'Valid',
                    detail: 'Static meta/text asset exists in built dist/.',
                });
            }
            continue;
        }
        const targetPage = pageMap.get(route);
        if (!targetPage) {
            issues.push({
                severity: 'error',
                code: 'LLMS_DEAD_LINK',
                route: '/llms.txt',
                message: `llms.txt links to missing route not found in built dist/: ${rawUrl}`,
            });
            llmsLinks.push({
                url: rawUrl,
                resolvedRoute: route,
                existsInDist: false,
                noindex: false,
                canonicalUrl: null,
                matchesCanonical: false,
                foreignOrigin: false,
                status: 'DeadLink',
                detail: `Route ${route} does not exist in built dist/.`,
            });
            continue;
        }
        if (targetPage.noindex) {
            issues.push({
                severity: 'error',
                code: 'LLMS_NOINDEX_LINK',
                route: '/llms.txt',
                message: `llms.txt links to noindex route ${route}: ${rawUrl}`,
            });
            llmsLinks.push({
                url: rawUrl,
                resolvedRoute: route,
                existsInDist: true,
                noindex: true,
                canonicalUrl: targetPage.canonical || null,
                matchesCanonical: false,
                foreignOrigin: false,
                status: 'NoindexLeak',
                detail: `Route ${route} is marked noindex and must not be promoted in llms.txt.`,
            });
            continue;
        }
        const linkedNormalizedAbs = `${parsed.origin}${parsed.pathname}`;
        const matchesCanonical = Boolean(targetPage.canonical && linkedNormalizedAbs === targetPage.canonical);
        if (!matchesCanonical) {
            issues.push({
                severity: 'error',
                code: 'LLMS_CANONICAL_MISMATCH',
                route: '/llms.txt',
                message: `llms.txt link ${rawUrl} does not match canonical URL ${targetPage.canonical}.`,
            });
            llmsLinks.push({
                url: rawUrl,
                resolvedRoute: route,
                existsInDist: true,
                noindex: false,
                canonicalUrl: targetPage.canonical || null,
                matchesCanonical: false,
                foreignOrigin: false,
                status: 'CanonicalMismatch',
                detail: `Linked ${linkedNormalizedAbs} != canonical ${targetPage.canonical}.`,
            });
            continue;
        }
        llmsLinks.push({
            url: rawUrl,
            resolvedRoute: route,
            existsInDist: true,
            noindex: false,
            canonicalUrl: targetPage.canonical,
            matchesCanonical: true,
            foreignOrigin: false,
            status: 'Valid',
            detail: 'Exists in dist/, indexable, and matches canonical URL.',
        });
    }
    return {
        report: {
            present: true,
            navigationHygieneNotice: LLMS_NAVIGATION_HYGIENE_NOTICE,
            totalLinks: llmsLinks.length,
            validCount: llmsLinks.filter((l) => l.status === 'Valid').length,
            deadLinkCount: llmsLinks.filter((l) => l.status === 'DeadLink').length,
            noindexLinkCount: llmsLinks.filter((l) => l.status === 'NoindexLeak').length,
            canonicalMismatchCount: llmsLinks.filter((l) => l.status === 'CanonicalMismatch').length,
            foreignLinkCount: llmsLinks.filter((l) => l.status === 'ForeignOrigin').length,
            links: llmsLinks,
        },
        issues,
    };
}
