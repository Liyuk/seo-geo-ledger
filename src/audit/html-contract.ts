import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type {
  LlmsTxtLinkCheck,
  LlmsTxtReport,
  LocaleCode,
  PageContractIssue,
  PageContractRecord,
  PageContractReport,
} from '../shared/types.ts';
import { readImageFileSize } from './image-size.ts';

export const DEFAULT_TITLE_WIDTH_BUDGET = 60;
export const LLMS_NAVIGATION_HYGIENE_NOTICE =
  'Optional llms.txt navigation hygiene audit only — verifies linked URLs exist in built dist/, are not noindex, and match canonical URLs. Never treated as an AI citation guarantee.';

export interface AuditContractOptions {
  distDir: string;
  origin: string;
  titleBudget?: number;
  minSsrBodyChars?: number;
  bilingualLocales?: { defaultLocale: LocaleCode; secondaryLocale: LocaleCode; secondaryPrefix: string } | null;
  requireJsonLd?: boolean;
  requireOg?: boolean;
  requireSitemap?: boolean;
  requireRobots?: boolean;
}

export function visualWidth(value: string): number {
  let width = 0;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    const wide =
      (code >= 0x1100 && code <= 0x115f) ||
      (code >= 0x2e80 && code <= 0xa4cf) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6);
    width += wide ? 2 : 1;
  }
  return width;
}

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const target = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(target) : [target];
    }),
  );
  return nested.flat();
}

async function isFile(candidate: string): Promise<boolean> {
  try {
    return (await stat(candidate)).isFile();
  } catch {
    return false;
  }
}

function pageRoute(distDir: string, htmlFile: string): string {
  const rel = path.relative(distDir, htmlFile).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function tags(html: string, tagName: string): string[] {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'giu'))].map((m) => m[0]);
}

function tagAttribute(tag: string, name: string): string {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'iu'));
  return match?.[1] ?? match?.[2] ?? '';
}

function metaContent(html: string, attribute: string, value: string): string {
  const tag = tags(html, 'meta').find(
    (candidate) => tagAttribute(candidate, attribute).toLowerCase() === value.toLowerCase(),
  );
  return tagAttribute(tag ?? '', 'content');
}

function linkValues(html: string, rel: string): { href: string; hreflang: string }[] {
  return tags(html, 'link')
    .filter((tag) => tagAttribute(tag, 'rel').toLowerCase().split(/\s+/u).includes(rel))
    .map((tag) => ({
      href: tagAttribute(tag, 'href'),
      hreflang: tagAttribute(tag, 'hreflang'),
    }));
}

function textContent(html: string, tagName: string): string {
  return (
    html
      .match(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)</${tagName}>`, 'iu'))?.[1]
      ?.replace(/<[^>]+>/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim() ?? ''
  );
}

export function normalizeRoutePath(value: string, origin: string): string {
  const url = new URL(value, origin);
  return url.pathname.endsWith('/') || url.pathname.includes('.')
    ? url.pathname
    : `${url.pathname}/`;
}

function extractBodyText(html: string): string {
  const mainOrBody =
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/iu)?.[1] ??
    html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/iu)?.[1] ??
    html;
  return mainOrBody
    .replace(/<script\b[\s\S]*?<\/script>/giu, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/giu, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/giu, ' ')
    .replace(/<[^>]+>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

function parseJsonLd(html: string): { nodes: Record<string, unknown>[]; malformed: boolean } {
  const nodes: Record<string, unknown>[] = [];
  let malformed = false;
  const openTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/giu)];
  for (const [, attrs, raw] of openTags) {
    if (tagAttribute(`<script ${attrs ?? ''}>`, 'type').toLowerCase() !== 'application/ld+json') {
      continue;
    }
    try {
      const parsed = JSON.parse((raw ?? '').trim()) as Record<string, unknown> & {
        '@graph'?: Record<string, unknown>[];
      };
      if (Array.isArray(parsed['@graph'])) {
        nodes.push(...parsed['@graph']);
      } else {
        nodes.push(parsed);
      }
    } catch {
      malformed = true;
    }
  }
  return { nodes, malformed };
}

function expectedLocaleAlternates(
  route: string,
  origin: string,
  bilingual: NonNullable<AuditContractOptions['bilingualLocales']>,
): Record<string, string> {
  const prefix = bilingual.secondaryPrefix.endsWith('/')
    ? bilingual.secondaryPrefix
    : `${bilingual.secondaryPrefix}/`;
  const cleanPrefix = prefix.slice(0, -1); // e.g. '/en'
  const rootRoute = route.startsWith(prefix)
    ? route.slice(cleanPrefix.length) || '/'
    : route;
  const secondaryRoute = rootRoute === '/' ? prefix : `${cleanPrefix}${rootRoute}`;
  return {
    [bilingual.defaultLocale]: `${origin}${rootRoute}`,
    [bilingual.secondaryLocale]: `${origin}${secondaryRoute}`,
    'x-default': `${origin}${rootRoute}`,
  };
}

function extractLlmsLinks(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const add = (raw: string) => {
    const clean = raw.trim().replace(/[.,;]+$/u, '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      found.push(clean);
    }
  };
  for (const match of text.matchAll(/\[[^\]]+\]\(([^)\s]+)\)/gu)) {
    if (match[1]) add(match[1]);
  }
  for (const match of text.matchAll(/https?:\/\/[^\s)>\]]+/gu)) {
    add(match[0]);
  }
  return found;
}

function emptyLlmsReport(present = false): LlmsTxtReport {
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

export async function auditPages(options: AuditContractOptions): Promise<PageContractReport> {
  const origin = options.origin.replace(/\/+$/u, '');
  const titleBudget = options.titleBudget ?? DEFAULT_TITLE_WIDTH_BUDGET;
  const minSsrBodyChars = options.minSsrBodyChars ?? 40;
  const requireJsonLd = options.requireJsonLd ?? true;
  const requireOg = options.requireOg ?? true;
  const requireSitemap = options.requireSitemap ?? true;
  const requireRobots = options.requireRobots ?? true;

  const errors: PageContractIssue[] = [];
  const warnings: PageContractIssue[] = [];
  const pushError = (code: string, route: string, message: string) => {
    const issue: PageContractIssue = { severity: 'error', code, route, message };
    errors.push(issue);
    return issue;
  };
  const pushWarning = (code: string, route: string, message: string) => {
    const issue: PageContractIssue = { severity: 'warning', code, route, message };
    warnings.push(issue);
    return issue;
  };

  let files: string[];
  try {
    files = await walk(options.distDir);
  } catch {
    pushError(
      'DIST_MISSING',
      '/',
      `Build directory not found: ${options.distDir}`,
    );
    return {
      origin,
      distDir: options.distDir,
      titleBudget,
      checkedPages: 0,
      indexablePages: 0,
      noindexPages: 0,
      passCount: 0,
      failCount: 1,
      sitemapUrls: 0,
      robotsTxtPresent: false,
      robotsSitemapValid: false,
      llmsTxtPresent: false,
      llmsTxtReport: emptyLlmsReport(false),
      pages: [],
      errors,
      warnings,
    };
  }

  const htmlFiles = files.filter((f) => f.endsWith('.html')).sort();
  const pages: PageContractRecord[] = [];
  const indexableMap = new Map<string, PageContractRecord>();
  const allPagesMap = new Map<string, PageContractRecord>();

  // Parse sitemap URLs early so each PageContractRecord records inSitemap accurately.
  const sitemapFiles = files.filter((file) => {
    const base = path.basename(file);
    return (
      file.endsWith('.xml') &&
      (base === 'sitemap.xml' ||
        (base.startsWith('sitemap-') && base !== 'sitemap-index.xml'))
    );
  });

  const sitemapRoutes = new Set<string>();
  const rawSitemapUrls: string[] = [];
  if (sitemapFiles.length === 0) {
    if (requireSitemap) {
      pushError('SITEMAP_MISSING', '/', 'No sitemap.xml or sitemap-*.xml found in dist.');
    }
  } else {
    for (const smFile of sitemapFiles) {
      const xml = await readFile(smFile, 'utf8');
      for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/giu)) {
        const rawUrl = (match[1] ?? '').trim();
        if (!rawUrl) continue;
        rawSitemapUrls.push(rawUrl);
        try {
          const parsed = new URL(rawUrl);
          if (parsed.origin !== origin) {
            pushError(
              'SITEMAP_FOREIGN_ORIGIN',
              rawUrl,
              `Sitemap contains non-origin URL: ${rawUrl}`,
            );
          } else {
            sitemapRoutes.add(normalizeRoutePath(parsed.pathname, origin));
          }
        } catch {
          pushError('SITEMAP_INVALID_URL', rawUrl, `Invalid URL in sitemap: ${rawUrl}`);
        }
      }
    }
  }

  for (const file of htmlFiles) {
    const route = pageRoute(options.distDir, file);
    if (route === '/404.html') continue;

    const html = await readFile(file, 'utf8');
    const pageIssues: PageContractIssue[] = [];
    const addErr = (code: string, msg: string) => pageIssues.push(pushError(code, route, msg));

    const lang = tagAttribute(html.match(/<html\b[^>]*>/iu)?.[0] ?? '', 'lang');
    const title = textContent(html, 'title');
    const ogTitle = metaContent(html, 'property', 'og:title');
    const effectiveSeoTitle = ogTitle && ogTitle.length <= title.length ? ogTitle : title;
    const titleWidth = visualWidth(effectiveSeoTitle);
    const titleWithinBudget = titleWidth > 0 && titleWidth <= titleBudget;
    const description = metaContent(html, 'name', 'description');
    const robotsMeta = metaContent(html, 'name', 'robots');
    const noindex = /\bnoindex\b/iu.test(robotsMeta);
    const canonicalLinks = linkValues(html, 'canonical');
    const canonical = canonicalLinks[0]?.href ?? '';
    const inSitemap = sitemapRoutes.has(route);

    if (!lang) addErr('MISSING_LANG', 'Missing <html lang="..."> attribute.');
    if (!title) addErr('MISSING_TITLE', 'Missing non-empty <title>.');
    if (title && !titleWithinBudget) {
      addErr(
        'TITLE_OVER_BUDGET',
        `Title width ${titleWidth} columns exceeds ${titleBudget}-column budget (CJK=2, ASCII=1).`,
      );
    }
    if (!description) addErr('MISSING_DESCRIPTION', 'Missing non-empty <meta name="description">.');

    let canonicalValid = false;
    if (canonicalLinks.length !== 1) {
      addErr('CANONICAL_COUNT', `Expected exactly 1 canonical link, found ${canonicalLinks.length}.`);
    } else {
      try {
        const parsed = new URL(canonical);
        if (parsed.origin !== origin) {
          addErr('CANONICAL_ORIGIN', `Canonical origin ${parsed.origin} !== ${origin}.`);
        } else if (normalizeRoutePath(canonical, origin) !== route) {
          addErr('CANONICAL_MISMATCH', `Canonical ${canonical} does not match route ${route}.`);
        } else {
          canonicalValid = true;
        }
      } catch {
        addErr('CANONICAL_INVALID', `Canonical is not a valid absolute URL: ${canonical}`);
      }
    }

    const bodyText = extractBodyText(html);
    const ssrBodyChars = bodyText.length;
    const ssrReadable = ssrBodyChars >= minSsrBodyChars;
    const soft404Suspected =
      ssrBodyChars < 240 &&
      /(?:\b404\b|page not found|cannot be found|页面不存在)/iu.test(bodyText);

    const h1Tags = html.match(/<h1[\s>]/giu) ?? [];
    const h1Count = h1Tags.length;
    const h1Text = textContent(html, 'h1');

    const altList = linkValues(html, 'alternate').filter((l) => Boolean(l.hreflang));
    const hreflangAlternates = Object.fromEntries(altList.map((a) => [a.hreflang, a.href]));

    const { nodes, malformed } = parseJsonLd(html);
    const jsonLdTypes = nodes
      .map((n) => String(n['@type'] ?? ''))
      .filter(Boolean);

    const ogUrl = metaContent(html, 'property', 'og:url');
    const ogDescription = metaContent(html, 'property', 'og:description');
    const ogImage = metaContent(html, 'property', 'og:image');
    const twitterCard = metaContent(html, 'name', 'twitter:card');
    const ogComplete = Boolean(ogTitle && ogDescription && ogUrl && ogImage && twitterCard);

    let ogImageDims: { width: number; height: number } | null = null;
    let jsonLdValid = !malformed;

    if (noindex) {
      if (inSitemap) {
        addErr('NOINDEX_IN_SITEMAP', `Noindex route ${route} must NOT appear in sitemap.`);
      }
      const noindexRecord: PageContractRecord = {
        route,
        file,
        locale: lang === 'en' ? 'en' : 'zh-CN',
        lang,
        title,
        seoTitle: effectiveSeoTitle,
        titleWidth,
        titleWithinBudget,
        description,
        canonical,
        canonicalValid,
        noindex: true,
        inSitemap,
        h1Count,
        h1Text,
        ssrBodyChars,
        ssrReadable,
        soft404Suspected,
        hreflangAlternates,
        hreflangSymmetric: true,
        jsonLdTypes,
        jsonLdValid,
        ogComplete,
        ogImage,
        ogImageDims,
        status: pageIssues.some((i) => i.severity === 'error') ? 'Fail' : 'Excluded',
        issues: pageIssues,
      };
      pages.push(noindexRecord);
      allPagesMap.set(route, noindexRecord);
      continue;
    }

    // Indexable checks
    if (requireSitemap && !inSitemap) {
      addErr('MISSING_FROM_SITEMAP', `Indexable route ${route} is missing from sitemap.`);
    }
    if (h1Count !== 1 || !h1Text) {
      addErr('H1_CONTRACT', `Expected exactly 1 visible <h1>, found ${h1Count}.`);
    }
    if (!ssrReadable) {
      addErr(
        'EMPTY_JS_SHELL',
        `SSR body text has only ${ssrBodyChars} chars (< ${minSsrBodyChars}); crawler may see empty JS shell.`,
      );
    }
    if (soft404Suspected) {
      addErr('SOFT_404', `Route ${route} contains soft-404 text on a static 200 HTML page.`);
    }

    if (options.bilingualLocales) {
      const expected = expectedLocaleAlternates(route, origin, options.bilingualLocales);
      for (const [hl, target] of Object.entries(expected)) {
        const matches = altList.filter((l) => l.hreflang === hl);
        if (matches.length !== 1 || matches[0]?.href !== target) {
          addErr(
            'HREFLANG_MISMATCH',
            `Expected hreflang=${hl} -> ${target}, got ${matches.map((m) => m.href).join(', ') || 'missing'}.`,
          );
        }
      }
    }

    if (requireOg) {
      if (!ogComplete) {
        addErr('OG_INCOMPLETE', 'Missing required Open Graph / Twitter metadata (og:title, og:description, og:url, og:image, twitter:card).');
      } else if (ogUrl !== canonical) {
        addErr('OG_URL_MISMATCH', `og:url (${ogUrl}) must match canonical (${canonical}).`);
      }
      if (ogImage.startsWith(`${origin}/`)) {
        const relImg = decodeURIComponent(new URL(ogImage).pathname);
        const imgFile = path.join(options.distDir, relImg);
        if (!(await isFile(imgFile))) {
          addErr('OG_IMAGE_MISSING', `og:image target missing in dist: ${ogImage}`);
        } else {
          const actual = readImageFileSize(imgFile);
          ogImageDims = actual ?? null;
          const declaredW = Number(metaContent(html, 'property', 'og:image:width'));
          const declaredH = Number(metaContent(html, 'property', 'og:image:height'));
          if (declaredW && declaredH) {
            if (!actual || actual.width !== declaredW || actual.height !== declaredH) {
              addErr(
                'OG_IMAGE_DIMENSIONS',
                `og:image actual ${actual ? `${actual.width}x${actual.height}` : 'unreadable'} !== declared ${declaredW}x${declaredH}.`,
              );
            }
          } else if (!actual && !relImg.endsWith('.svg')) {
            addErr('OG_IMAGE_UNREADABLE', `og:image file unreadable: ${ogImage}`);
          }
        }
      }
    }

    if (requireJsonLd) {
      if (malformed || nodes.length === 0) {
        jsonLdValid = false;
        addErr('JSONLD_MISSING_OR_INVALID', 'Missing or malformed JSON-LD structured data.');
      } else {
        const website = nodes.find((n) => n['@type'] === 'WebSite');
        const pageNode = nodes.find(
          (n) => n['@type'] === 'WebPage' || n['@type'] === 'CollectionPage',
        );
        if (!website?.['@id']) {
          jsonLdValid = false;
          addErr('JSONLD_WEBSITE', 'JSON-LD missing WebSite @id.');
        }
        if (!pageNode?.['@id'] || pageNode.url !== canonical || pageNode.inLanguage !== lang) {
          jsonLdValid = false;
          addErr(
            'JSONLD_WEBPAGE',
            'JSON-LD WebPage must have @id, url matching canonical, and inLanguage matching <html lang>.',
          );
        }
        if (metaContent(html, 'property', 'og:type') === 'article') {
          const articleNode = nodes.find((n) =>
            [
              'Article',
              'ScholarlyArticle',
              'TechArticle',
              'SoftwareSourceCode',
              'CreativeWork',
              'ImageGallery',
            ].includes(String(n['@type'] ?? '')),
          );
          if (!articleNode) {
            jsonLdValid = false;
            addErr('JSONLD_ARTICLE', 'Article page missing typed content JSON-LD node.');
          } else if (
            articleNode.url !== canonical ||
            articleNode.inLanguage !== lang ||
            (!articleNode.datePublished &&
              articleNode['@type'] !== 'SoftwareSourceCode' &&
              articleNode['@type'] !== 'CreativeWork')
          ) {
            jsonLdValid = false;
            addErr(
              'JSONLD_ARTICLE_FIELDS',
              'Content JSON-LD node must match canonical/inLanguage and include datePublished.',
            );
          }
        }
      }
    }

    const record: PageContractRecord = {
      route,
      file,
      locale: lang === 'en' ? 'en' : 'zh-CN',
      lang,
      title,
      seoTitle: effectiveSeoTitle,
      titleWidth,
      titleWithinBudget,
      description,
      canonical,
      canonicalValid,
      noindex: false,
      inSitemap,
      h1Count,
      h1Text,
      ssrBodyChars,
      ssrReadable,
      soft404Suspected,
      hreflangAlternates,
      hreflangSymmetric: true,
      jsonLdTypes,
      jsonLdValid,
      ogComplete,
      ogImage,
      ogImageDims,
      status: pageIssues.some((i) => i.severity === 'error') ? 'Fail' : 'Pass',
      issues: pageIssues,
    };
    pages.push(record);
    indexableMap.set(route, record);
    allPagesMap.set(route, record);
  }

  // Bidirectional hreflang symmetry verification across all indexable pages
  for (const page of indexableMap.values()) {
    for (const [hl, href] of Object.entries(page.hreflangAlternates)) {
      if (hl === 'x-default') continue;
      try {
        const parsed = new URL(href, origin);
        if (parsed.origin !== origin) continue;
        const targetRoute = normalizeRoutePath(parsed.pathname, origin);
        const targetPage = indexableMap.get(targetRoute);
        if (!targetPage) {
          page.hreflangSymmetric = false;
          page.status = 'Fail';
          page.issues.push(
            pushError(
              'HREFLANG_TARGET_MISSING',
              page.route,
              `hreflang=${hl} points to ${targetRoute}, which is not an indexable built route.`,
            ),
          );
          continue;
        }
        const backHref = targetPage.hreflangAlternates[page.lang];
        if (!backHref || normalizeRoutePath(backHref, origin) !== page.route) {
          page.hreflangSymmetric = false;
          page.status = 'Fail';
          page.issues.push(
            pushError(
              'HREFLANG_NOT_BIDIRECTIONAL',
              page.route,
              `hreflang=${hl} links to ${targetRoute}, which does not link back to ${page.route} for ${page.lang}.`,
            ),
          );
        }
      } catch {
        page.hreflangSymmetric = false;
        page.status = 'Fail';
        page.issues.push(
          pushError('HREFLANG_INVALID_URL', page.route, `Invalid hreflang URL: ${href}`),
        );
      }
    }
  }

  // Verify every sitemap URL resolves to an indexable built HTML file
  for (const smRoute of sitemapRoutes) {
    if (!indexableMap.has(smRoute)) {
      pushError(
        'SITEMAP_NON_INDEXABLE',
        smRoute,
        `Sitemap route ${smRoute} does not resolve to an indexable HTML file in dist.`,
      );
    }
  }

  // Robots.txt check
  const robotsPath = path.join(options.distDir, 'robots.txt');
  const robotsTxtPresent = await isFile(robotsPath);
  let robotsSitemapValid = false;
  if (!robotsTxtPresent) {
    if (requireRobots) pushError('ROBOTS_MISSING', '/robots.txt', 'robots.txt missing from dist.');
  } else {
    const robots = await readFile(robotsPath, 'utf8');
    const sitemapRefs = [...robots.matchAll(/^Sitemap:\s*(\S+)\s*$/gimu)].map((m) => m[1] ?? '');
    robotsSitemapValid = sitemapRefs.some(
      (ref) => ref === `${origin}/sitemap-index.xml` || ref === `${origin}/sitemap.xml`,
    );
    if (!robotsSitemapValid && requireRobots) {
      pushError(
        'ROBOTS_SITEMAP_MISMATCH',
        '/robots.txt',
        `robots.txt Sitemap directive should point to ${origin}/sitemap-index.xml or ${origin}/sitemap.xml.`,
      );
    }
  }

  // Optional llms.txt navigation hygiene validator (never required and never a citation guarantee!)
  const llmsPath = path.join(options.distDir, 'llms.txt');
  const llmsTxtPresent = await isFile(llmsPath);
  const llmsTxtReport = emptyLlmsReport(llmsTxtPresent);
  if (llmsTxtPresent) {
    const llms = await readFile(llmsPath, 'utf8');
    const llmsLinks: LlmsTxtLinkCheck[] = [];
    for (const rawUrl of extractLlmsLinks(llms)) {
      let parsed: URL;
      try {
        parsed = new URL(rawUrl, origin);
      } catch {
        pushWarning('LLMS_INVALID_URL', '/llms.txt', `Invalid URL in llms.txt: ${rawUrl}`);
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
        pushWarning('LLMS_FOREIGN_URL', '/llms.txt', `llms.txt links outside origin: ${rawUrl}`);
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
      const isMetaFile =
        parsed.pathname === '/llms.txt' ||
        parsed.pathname === '/robots.txt' ||
        parsed.pathname.endsWith('.xml') ||
        parsed.pathname.endsWith('.md') ||
        parsed.pathname.endsWith('.txt');

      if (isMetaFile) {
        const metaExists = await isFile(path.join(options.distDir, parsed.pathname.replace(/^\/+/u, '')));
        if (!metaExists) {
          pushError('LLMS_DEAD_LINK', '/llms.txt', `llms.txt links to missing meta/text file in dist: ${rawUrl}`);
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
        } else {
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

      const targetPage = allPagesMap.get(route);
      if (!targetPage) {
        pushError(
          'LLMS_DEAD_LINK',
          '/llms.txt',
          `llms.txt links to missing route not found in built dist/: ${rawUrl}`,
        );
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
        pushError(
          'LLMS_NOINDEX_LINK',
          '/llms.txt',
          `llms.txt links to noindex route ${route}: ${rawUrl}`,
        );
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
      const matchesCanonical = Boolean(
        targetPage.canonical && linkedNormalizedAbs === targetPage.canonical,
      );
      if (!matchesCanonical) {
        pushError(
          'LLMS_CANONICAL_MISMATCH',
          '/llms.txt',
          `llms.txt link ${rawUrl} does not match canonical URL ${targetPage.canonical}.`,
        );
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

    llmsTxtReport.totalLinks = llmsLinks.length;
    llmsTxtReport.validCount = llmsLinks.filter((l) => l.status === 'Valid').length;
    llmsTxtReport.deadLinkCount = llmsLinks.filter((l) => l.status === 'DeadLink').length;
    llmsTxtReport.noindexLinkCount = llmsLinks.filter((l) => l.status === 'NoindexLeak').length;
    llmsTxtReport.canonicalMismatchCount = llmsLinks.filter((l) => l.status === 'CanonicalMismatch').length;
    llmsTxtReport.foreignLinkCount = llmsLinks.filter((l) => l.status === 'ForeignOrigin').length;
    llmsTxtReport.links = llmsLinks;
  }

  const indexablePages = pages.filter((p) => !p.noindex).length;
  const noindexPages = pages.filter((p) => p.noindex).length;
  const passCount = pages.filter((p) => p.status === 'Pass').length;
  const failCount = pages.filter((p) => p.status === 'Fail').length;

  return {
    origin,
    distDir: options.distDir,
    titleBudget,
    checkedPages: pages.length,
    indexablePages,
    noindexPages,
    passCount,
    failCount,
    sitemapUrls: sitemapRoutes.size,
    robotsTxtPresent,
    robotsSitemapValid,
    llmsTxtPresent,
    llmsTxtReport,
    pages,
    errors,
    warnings,
  };
}
