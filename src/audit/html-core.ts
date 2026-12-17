import type {
  LocaleCode,
  PageContractIssue,
  PageContractRecord,
} from '../shared/types.ts';
import { normalizeRoutePath } from './llms-core.ts';

export const DEFAULT_TITLE_WIDTH_BUDGET = 60;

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

export interface SingleHtmlAuditResult {
  record: PageContractRecord;
  metaDescriptionLength: number;
  wordCount: number;
  fixSnippets: { code: string; labelEn: string; labelZh: string; snippet: string }[];
}

export function auditSingleHtmlString(options: {
  html: string;
  route?: string;
  origin?: string;
  titleBudget?: number;
  minSsrBodyChars?: number;
}): SingleHtmlAuditResult {
  const html = options.html;
  const titleBudget = options.titleBudget ?? DEFAULT_TITLE_WIDTH_BUDGET;
  const minSsrBodyChars = options.minSsrBodyChars ?? 40;
  const canonicalLinks = linkValues(html, 'canonical');
  const canonical = canonicalLinks[0]?.href ?? '';

  let origin = (options.origin ?? 'https://liyuk.com').replace(/\/+$/u, '');
  let route = options.route ?? '/';
  if (canonical) {
    try {
      const parsed = new URL(canonical);
      if (!options.origin) origin = parsed.origin;
      if (!options.route) route = normalizeRoutePath(parsed.pathname, origin);
    } catch {
      // Keep fallback origin/route
    }
  }

  const issues: PageContractIssue[] = [];
  const fixSnippets: SingleHtmlAuditResult['fixSnippets'] = [];
  const addErr = (code: string, message: string) => {
    issues.push({ severity: 'error', code, route, message });
  };

  const lang = tagAttribute(html.match(/<html\b[^>]*>/iu)?.[0] ?? '', 'lang');
  const title = textContent(html, 'title');
  const ogTitle = metaContent(html, 'property', 'og:title');
  const effectiveSeoTitle = ogTitle && ogTitle.length <= title.length ? ogTitle : title;
  const titleWidth = visualWidth(effectiveSeoTitle);
  const titleWithinBudget = titleWidth > 0 && titleWidth <= titleBudget;
  const description = metaContent(html, 'name', 'description');
  const robotsMeta = metaContent(html, 'name', 'robots');
  const noindex = /\bnoindex\b/iu.test(robotsMeta);

  if (!lang) {
    addErr('MISSING_LANG', 'Missing <html lang="..."> attribute.');
    fixSnippets.push({
      code: 'MISSING_LANG',
      labelEn: 'Add document lang attribute',
      labelZh: '补充页面语言声明',
      snippet: '<html lang="en">',
    });
  }
  if (!title) {
    addErr('MISSING_TITLE', 'Missing non-empty <title>.');
    fixSnippets.push({
      code: 'MISSING_TITLE',
      labelEn: 'Add descriptive <title>',
      labelZh: '补充页面标题',
      snippet: `<title>Concise Page Title (<= ${titleBudget} cols)</title>`,
    });
  } else if (!titleWithinBudget) {
    addErr(
      'TITLE_OVER_BUDGET',
      `Title width ${titleWidth} columns exceeds ${titleBudget}-column budget (CJK=2, ASCII=1).`,
    );
    fixSnippets.push({
      code: 'TITLE_OVER_BUDGET',
      labelEn: 'Trim <title> within 60 visual columns',
      labelZh: '裁剪标题至 60 视觉列以内',
      snippet: `<title>${effectiveSeoTitle.slice(0, 48).trim()}…</title>`,
    });
  }
  if (!description) {
    addErr('MISSING_DESCRIPTION', 'Missing non-empty <meta name="description">.');
    fixSnippets.push({
      code: 'MISSING_DESCRIPTION',
      labelEn: 'Add meta description (<= 160 chars)',
      labelZh: '补充摘要 Meta Description',
      snippet: '<meta name="description" content="Clear 120-155 character summary of the page topic.">',
    });
  } else if (description.length > 160) {
    issues.push({
      severity: 'warning',
      code: 'META_DESCRIPTION_TOO_LONG',
      route,
      message: `Meta description is ${description.length} chars (> 160 SERP truncation threshold).`,
    });
    fixSnippets.push({
      code: 'META_DESCRIPTION_TOO_LONG',
      labelEn: 'Shorten meta description to <= 160 chars',
      labelZh: '精简 Meta Description 至 160 字符内',
      snippet: `<meta name="description" content="${description.slice(0, 155).trim()}…">`,
    });
  }

  let canonicalValid = false;
  if (canonicalLinks.length !== 1) {
    addErr('CANONICAL_COUNT', `Expected exactly 1 canonical link, found ${canonicalLinks.length}.`);
    fixSnippets.push({
      code: 'CANONICAL_COUNT',
      labelEn: 'Declare single self-referencing canonical',
      labelZh: '声明唯一自指规范链接',
      snippet: `<link rel="canonical" href="${origin}${route}">`,
    });
  } else {
    try {
      const parsed = new URL(canonical);
      if (parsed.origin !== origin) {
        addErr('CANONICAL_ORIGIN', `Canonical origin ${parsed.origin} !== ${origin}.`);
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
  if (!noindex && (h1Count !== 1 || !h1Text)) {
    addErr('H1_CONTRACT', `Expected exactly 1 visible <h1>, found ${h1Count}.`);
    fixSnippets.push({
      code: 'H1_CONTRACT',
      labelEn: 'Ensure single visible <h1>',
      labelZh: '保证唯一一级标题 <h1>',
      snippet: '<main>\n  <h1>Page Primary Heading</h1>\n  ...\n</main>',
    });
  }
  if (!noindex && !ssrReadable) {
    addErr(
      'EMPTY_JS_SHELL',
      `SSR body text has only ${ssrBodyChars} chars (< ${minSsrBodyChars}); crawler may see empty JS shell.`,
    );
  }
  if (!noindex && soft404Suspected) {
    addErr('SOFT_404', `Route ${route} contains soft-404 text on a 200 HTML document.`);
  }

  const altList = linkValues(html, 'alternate').filter((l) => Boolean(l.hreflang));
  const hreflangAlternates = Object.fromEntries(altList.map((a) => [a.hreflang, a.href]));
  const hasZh = Boolean(hreflangAlternates['zh-CN'] || hreflangAlternates['zh']);
  const hasEn = Boolean(hreflangAlternates['en']);
  const hreflangSymmetric = altList.length === 0 || (hasZh && hasEn);
  if (altList.length > 0 && !(hasZh && hasEn)) {
    addErr(
      'HREFLANG_ASYMMETRIC',
      `Detected partial hreflang alternates (${Object.keys(hreflangAlternates).join(', ')}); missing reciprocal zh-CN / en pair.`,
    );
    const counterpartRoute = route.startsWith('/en/') ? route.slice(3) || '/' : `/en${route}`;
    const missingHl = hasZh ? 'en' : 'zh-CN';
    fixSnippets.push({
      code: 'HREFLANG_ASYMMETRIC',
      labelEn: `Add missing hreflang="${missingHl}" alternate`,
      labelZh: `补齐缺失的 hreflang="${missingHl}" 双向链接`,
      snippet: `<link rel="alternate" hreflang="${missingHl}" href="${origin}${counterpartRoute}">`,
    });
  }

  const { nodes, malformed } = parseJsonLd(html);
  const jsonLdTypes = nodes.map((n) => String(n['@type'] ?? '')).filter(Boolean);
  const jsonLdValid = !malformed && nodes.length > 0;
  if (!noindex && !jsonLdValid) {
    issues.push({
      severity: 'warning',
      code: 'JSONLD_MISSING_OR_INVALID',
      route,
      message: 'Missing or invalid JSON-LD structured data block.',
    });
  }

  const ogUrl = metaContent(html, 'property', 'og:url');
  const ogDescription = metaContent(html, 'property', 'og:description');
  const ogImage = metaContent(html, 'property', 'og:image');
  const twitterCard = metaContent(html, 'name', 'twitter:card');
  const ogComplete = Boolean(ogTitle && ogDescription && ogUrl && ogImage && twitterCard);
  if (!noindex && !ogComplete) {
    issues.push({
      severity: 'warning',
      code: 'OG_INCOMPLETE',
      route,
      message: 'Incomplete Open Graph / Twitter metadata (og:title, og:description, og:url, og:image, twitter:card).',
    });
  }

  const locale: LocaleCode = lang.toLowerCase().startsWith('en') ? 'en' : 'zh-CN';
  const wordCount =
    locale === 'zh-CN'
      ? bodyText.replace(/\s+/gu, '').length
      : bodyText.split(/\s+/u).filter(Boolean).length;

  const hasError = issues.some((i) => i.severity === 'error');
  const record: PageContractRecord = {
    route,
    file: 'pasted-html',
    locale,
    lang: lang || locale,
    title,
    seoTitle: effectiveSeoTitle,
    titleWidth,
    titleWithinBudget,
    description,
    canonical,
    canonicalValid,
    noindex,
    inSitemap: false,
    h1Count,
    h1Text,
    ssrBodyChars,
    ssrReadable,
    soft404Suspected,
    hreflangAlternates,
    hreflangSymmetric,
    jsonLdTypes,
    jsonLdValid,
    ogComplete,
    ogImage,
    ogImageDims: null,
    status: noindex ? 'Excluded' : hasError ? 'Fail' : 'Pass',
    issues,
  };

  return {
    record,
    metaDescriptionLength: description.length,
    wordCount,
    fixSnippets,
  };
}

export interface SitemapXmlAuditResult {
  origin: string;
  totalUrls: number;
  validOriginUrls: number;
  duplicateUrls: string[];
  foreignOriginUrls: string[];
  invalidUrls: string[];
  missingTrailingSlashUrls: string[];
  uncrawledUrls: string[];
  routes: string[];
}

export function auditSitemapXmlString(options: {
  xml: string;
  origin: string;
  knownRoutes?: Set<string>;
}): SitemapXmlAuditResult {
  const origin = options.origin.replace(/\/+$/u, '');
  const rawLocs = [...options.xml.matchAll(/<loc>([^<]+)<\/loc>/giu)].map((m) =>
    (m[1] ?? '').trim(),
  );
  const seen = new Set<string>();
  const duplicateUrls: string[] = [];
  const foreignOriginUrls: string[] = [];
  const invalidUrls: string[] = [];
  const missingTrailingSlashUrls: string[] = [];
  const uncrawledUrls: string[] = [];
  const routes: string[] = [];

  for (const raw of rawLocs) {
    if (!raw) continue;
    if (seen.has(raw)) {
      duplicateUrls.push(raw);
      continue;
    }
    seen.add(raw);
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      invalidUrls.push(raw);
      continue;
    }
    if (parsed.origin !== origin) {
      foreignOriginUrls.push(raw);
      continue;
    }
    if (!parsed.pathname.endsWith('/') && !parsed.pathname.includes('.')) {
      missingTrailingSlashUrls.push(raw);
    }
    const normalized = normalizeRoutePath(parsed.pathname, origin);
    routes.push(normalized);
    if (options.knownRoutes && !options.knownRoutes.has(normalized)) {
      uncrawledUrls.push(normalized);
    }
  }

  return {
    origin,
    totalUrls: rawLocs.length,
    validOriginUrls: routes.length,
    duplicateUrls,
    foreignOriginUrls,
    invalidUrls,
    missingTrailingSlashUrls,
    uncrawledUrls,
    routes,
  };
}
