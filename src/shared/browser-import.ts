import {
  auditSingleHtmlString,
  auditSitemapXmlString,
  type SingleHtmlAuditResult,
  type SitemapXmlAuditResult,
} from '../audit/html-core.ts';
import { evaluateLlmsTxtAgainstPages } from '../audit/llms-core.ts';
import { buildSiteAuditIssues } from '../audit/site-audit-issues.ts';
import { analyzeBotLogs, parseAccessLogJsonl } from '../geo/bot-logs.ts';
import {
  auditRobotsPolicies,
  engineToSearchBot,
  evaluateRobotsForAgent,
  parseRobotsTxt,
  STANDARD_AI_AND_SEARCH_CRAWLERS,
} from '../geo/robots.ts';
import { buildLedgerReport, localeOf, parseGscCsv } from '../ledger/gsc-core.ts';
import type {
  BotAccessLogRow,
  DemoDatasetBundle,
  GeoEvaluationReport,
  GeoObservationRecord,
  GeoRatioMetric,
  GeoRevisionQueueItem,
  GscRow,
  LedgerDocument,
  PageContractRecord,
} from './types.ts';

export type { SingleHtmlAuditResult, SitemapXmlAuditResult };

export type LocalImportKind =
  | 'gsc-csv'
  | 'robots-txt'
  | 'llms-txt'
  | 'bot-logs-jsonl'
  | 'html'
  | 'sitemap-xml'
  | 'unknown';

export interface LocalImportSummary {
  kind: LocalImportKind;
  filename: string;
  detailEn: string;
  detailZh: string;
}

export function detectLocalImportKind(filename: string, content: string): LocalImportKind {
  const lower = filename.trim().toLowerCase();
  const trimmed = content.trim();

  if (lower === 'robots.txt' || /(^|[\/_-])robots\.txt$/u.test(lower)) {
    return 'robots-txt';
  }
  if (lower === 'llms.txt' || /(^|[\/_-])llms\.txt$/u.test(lower)) {
    return 'llms-txt';
  }
  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    return 'html';
  }
  if (lower.endsWith('.xml') || /sitemap.*\.xml$/u.test(lower)) {
    if (/<(urlset|sitemapindex)\b/iu.test(trimmed)) return 'sitemap-xml';
  }
  if (lower.endsWith('.jsonl') || lower.endsWith('.ndjson')) {
    return 'bot-logs-jsonl';
  }
  if (lower.endsWith('.csv')) {
    return 'gsc-csv';
  }

  // Content sniffing fallback for arbitrarily named files or pasted text
  if (/^<!doctype\s+html|<html\b|<head\b|<title>/iu.test(trimmed)) {
    return 'html';
  }
  if (/<(urlset|sitemapindex)\b/iu.test(trimmed) || /<loc>https?:\/\//iu.test(trimmed)) {
    return 'sitemap-xml';
  }
  if (/^user-agent\s*:/imu.test(trimmed) && /^(?:allow|disallow|sitemap)\s*:/imu.test(trimmed)) {
    return 'robots-txt';
  }

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const firstLine = trimmed.split(/\r?\n/u)[0] ?? '';
    if (
      /userAgent|user_agent|ClientRequestUserAgent|"ua"/iu.test(firstLine) ||
      /userAgent|user_agent|ClientRequestUserAgent|"ua"/iu.test(trimmed.slice(0, 600))
    ) {
      return 'bot-logs-jsonl';
    }
  }

  const firstHeader = (trimmed.replace(/^\uFEFF/u, '').split(/\r?\n/u)[0] ?? '').toLowerCase();
  if (
    firstHeader.includes(',') &&
    /(top queries|queries|query|热门查询|查询词|查询)/u.test(firstHeader)
  ) {
    return 'gsc-csv';
  }

  if (
    (lower.endsWith('.txt') || lower.endsWith('.md') || !lower) &&
    (/\[[^\]]+\]\([^)]+\)/u.test(trimmed) || /^https?:\/\//imu.test(trimmed))
  ) {
    return 'llms-txt';
  }

  return 'unknown';
}

export function buildDocumentsFromContractPages(
  pages: PageContractRecord[],
): LedgerDocument[] {
  return pages
    .filter((p) => !p.noindex && !p.route.includes('/staging-pr/'))
    .map((p) => {
      const slugWords = p.route
        .replace(/^\/(en\/)?(docs|consulting|projects|writing|research)\/\d{4}\/\d{2}\//u, '')
        .replace(/^\/(en\/)?(docs|consulting)\//u, '')
        .replace(/[-/]+/gu, ' ')
        .trim();
      return {
        url: p.route,
        locale: p.locale,
        title: p.title,
        description: p.description,
        keywords: slugWords ? [slugWords] : [],
        links: [],
        excerpts: [
          `# ${p.h1Text || p.title}\n\n${p.description}\n\n${slugWords}`,
        ],
        isStaticPage: true,
        recentUseCount: 1,
      };
    });
}

function stripOriginPath(page: string): string {
  const stripped = page.trim().replace(/^https?:\/\/[^/]+/iu, '');
  if (!stripped) return '';
  return stripped.startsWith('/') ? stripped : `/${stripped}`;
}

function buildFallbackDocumentsForCsvPages(
  rows: GscRow[],
  knownDocs: LedgerDocument[],
): LedgerDocument[] {
  const knownUrls = new Set(knownDocs.map((d) => d.url));
  const observedExternal = new Map<string, LedgerDocument>();
  for (const row of rows) {
    const route = stripOriginPath(row.page);
    if (!route || knownUrls.has(route) || observedExternal.has(route)) continue;
    const label = route.replace(/^\/+|\/+$/gu, '').replace(/[-_/]+/gu, ' ');
    observedExternal.set(route, {
      url: route,
      locale: localeOf(row.query),
      title: label || route,
      description: '',
      keywords: [],
      links: [],
      excerpts: label ? [label] : [],
      isStaticPage: false,
      recentUseCount: row.clicks > 0 ? row.clicks : 1,
    });
  }
  return [...knownDocs, ...observedExternal.values()];
}

export function applyGscCsvToBundle(
  current: DemoDatasetBundle,
  csvText: string,
  filename = 'Queries.csv',
): { bundle: DemoDatasetBundle; summary: LocalImportSummary; rowCount: number } {
  const webRows = parseGscCsv(csvText);
  if (webRows.length === 0) {
    throw new Error(`No query rows found in ${filename}.`);
  }
  const baseDocs = buildDocumentsFromContractPages(current.contractReport.pages);
  const documents = buildFallbackDocumentsForCsvPages(webRows, baseDocs);

  const ledgerReport = buildLedgerReport({
    webRows,
    genAiRows: [],
    documents,
    builtAt: new Date().toISOString(),
    apiLimitsNotice:
      'Browser-local GSC CSV import active; GenAI aggregate rows stay isolated unless imported separately.',
  });

  const bundle: DemoDatasetBundle = {
    ...current,
    ledgerReport,
  };

  return {
    bundle,
    rowCount: webRows.length,
    summary: {
      kind: 'gsc-csv',
      filename,
      detailEn: `${ledgerReport.totalQueries} queries (${ledgerReport.totalImpressions.toLocaleString()} imp, ${ledgerReport.totalClicks.toLocaleString()} clicks)`,
      detailZh: `${ledgerReport.totalQueries} 条查询（${ledgerReport.totalImpressions.toLocaleString()} 展示，${ledgerReport.totalClicks.toLocaleString()} 点击）`,
    },
  };
}

function collectRobotsAuditPaths(robotsTxt: string, fallbackPaths: string[]): string[] {
  const discovered: string[] = ['/'];
  for (const line of robotsTxt.split(/\r?\n/u)) {
    const clean = line.replace(/#.*$/u, '').trim();
    const match = clean.match(/^(?:allow|disallow)\s*:\s*(\S+)/iu);
    if (!match?.[1]) continue;
    const raw = match[1].trim();
    if (!raw || raw === '/' || raw.includes('*')) continue;
    const normalized = raw.startsWith('/') ? raw : `/${raw}`;
    if (!discovered.includes(normalized)) discovered.push(normalized);
    if (discovered.length >= 4) break;
  }
  if (discovered.length === 1 && fallbackPaths.length > 0) {
    return [...new Set(['/', ...fallbackPaths])].slice(0, 4);
  }
  return discovered;
}

function ratio(numerator: number, denominator: number, label: string): GeoRatioMetric {
  return {
    numerator,
    denominator,
    rate: denominator > 0 ? numerator / denominator : 0,
    label,
  };
}

function reevaluateGeoReportWithRobots(
  baseGeo: GeoEvaluationReport,
  robotsTxt: string,
  auditPaths: string[],
): GeoEvaluationReport {
  const groups = parseRobotsTxt(robotsTxt);
  const observations: GeoObservationRecord[] = baseGeo.observations.map((obs) => {
    // Preserve HTTP 403/429 WAF block as Blocked (Audit Integrity Guard).
    if (obs.coverageState === 'Blocked') {
      return obs;
    }

    const bot = engineToSearchBot(obs.engine);
    const check = evaluateRobotsForAgent(groups, bot, obs.target_url);

    if (!check.allowed) {
      return {
        ...obs,
        coverageState: 'Excluded',
        presence: 'NotMentioned',
        claimSupport: 'NotApplicable',
        ghostCitation: false,
        lifecycleState: 'Blocked',
        brandMentioned: false,
        citation_url: null,
        retrievedUrls: [],
        foundInGrounding: false,
        foundInUncited: false,
        source_span: null,
        error_type: 'access_blocked',
        blocked_reason: `Excluded by imported robots.txt for ${bot} (${check.matchedRule})`,
      };
    }

    if (obs.coverageState === 'Excluded' && !obs.answer_excerpt.trim()) {
      return {
        ...obs,
        coverageState: 'Unknown',
        presence: 'NotMentioned',
        claimSupport: 'NotApplicable',
        lifecycleState: 'Unknown',
        error_type: 'access_blocked',
        blocked_reason: `Allowed in imported robots.txt for ${bot}, but snapshot has no recorded answer payload (Unknown).`,
      };
    }

    return obs;
  });

  const checkedObs = observations.filter((o) => o.coverageState === 'Checked');
  const blockedRuns = observations.filter((o) => o.coverageState === 'Blocked').length;
  const excludedRuns = observations.filter((o) => o.coverageState === 'Excluded').length;
  const unknownRuns = observations.filter((o) => o.coverageState === 'Unknown').length;

  const mentionRuns = checkedObs.filter((o) => o.brandMentioned).length;
  const foundInRuns = checkedObs.filter((o) => o.foundInUncited).length;
  const citedObs = checkedObs.filter((o) => o.presence === 'Cited');
  const supportedRuns = checkedObs.filter((o) => o.claimSupport === 'ClaimSupported').length;
  const ghostRuns = citedObs.filter((o) => o.ghostCitation).length;

  const revisionQueue: GeoRevisionQueueItem[] = observations
    .filter(
      (o) =>
        o.coverageState !== 'Checked' ||
        o.claimSupport === 'Contradicted' ||
        o.claimSupport === 'Stale' ||
        o.ghostCitation ||
        (o.presence === 'Cited' && o.claimSupport === 'Unverified'),
    )
    .map((o) => ({
      evidence_id: o.evidence_id,
      prompt_id: o.prompt_id,
      engine: o.engine,
      run_idx: o.run_idx,
      target_url: o.target_url,
      lifecycleState: o.lifecycleState,
      claimSupport: o.claimSupport,
      error_type: o.error_type,
      reason:
        o.blocked_reason ??
        (o.claimSupport === 'Stale'
          ? `Page changed from ${o.page_version_sha.slice(0, 8)} to ${o.current_page_version_sha?.slice(0, 8) ?? 'unknown'}`
          : o.claimSupport === 'Contradicted'
            ? `Answer contradicts source span (${o.error_type})`
            : o.ghostCitation
              ? 'Citation URL emitted without brand mention or claim support'
              : 'Cited source span could not be verified against pinned page'),
      page_version_sha: o.page_version_sha,
      current_page_version_sha: o.current_page_version_sha,
    }));

  const crawlerAudit = auditPaths.flatMap((p) =>
    auditRobotsPolicies(robotsTxt, p, STANDARD_AI_AND_SEARCH_CRAWLERS),
  );

  return {
    ...baseGeo,
    overallCoverageVerdict:
      blockedRuns + excludedRuns + unknownRuns > 0 ? 'INCOMPLETE_OR_BLOCKED' : 'COMPLETE',
    totalRuns: observations.length,
    checkedRuns: checkedObs.length,
    blockedRuns,
    excludedRuns,
    unknownRuns,
    metrics: {
      mentionRate: ratio(mentionRuns, checkedObs.length, baseGeo.metrics.mentionRate.label),
      foundInRate: ratio(foundInRuns, checkedObs.length, baseGeo.metrics.foundInRate.label),
      citationRate: ratio(citedObs.length, checkedObs.length, baseGeo.metrics.citationRate.label),
      claimSupportRate: ratio(supportedRuns, checkedObs.length, baseGeo.metrics.claimSupportRate.label),
      citedSupportRate: ratio(supportedRuns, citedObs.length, baseGeo.metrics.citedSupportRate.label),
      ghostCitationRate: ratio(ghostRuns, citedObs.length, baseGeo.metrics.ghostCitationRate.label),
    },
    observations,
    revisionQueue,
    crawlerAudit,
  };
}

export function applyRobotsTxtToBundle(
  current: DemoDatasetBundle,
  baseGeoReport: GeoEvaluationReport,
  robotsTxt: string,
  activeBotLogs: BotAccessLogRow[],
  filename = 'robots.txt',
): { bundle: DemoDatasetBundle; summary: LocalImportSummary } {
  const existingPaths = [...new Set(baseGeoReport.crawlerAudit.map((c) => c.path))];
  const auditPaths = collectRobotsAuditPaths(robotsTxt, existingPaths);
  const geoReport = reevaluateGeoReportWithRobots(baseGeoReport, robotsTxt, auditPaths);
  const botLogReport = analyzeBotLogs(robotsTxt, activeBotLogs, {
    analyzedAt: new Date().toISOString(),
  });
  const hasSitemap = /^sitemap\s*:\s*https?:\/\//imu.test(robotsTxt);

  const allowedRules = geoReport.crawlerAudit.filter((c) => c.allowed).length;
  const totalRules = geoReport.crawlerAudit.length;

  const nextContractReport = {
    ...current.contractReport,
    robotsTxtPresent: true,
    robotsSitemapValid: hasSitemap,
  };

  return {
    bundle: {
      ...current,
      robotsTxt,
      geoReport,
      botLogReport,
      contractReport: nextContractReport,
      siteAuditIssues: buildSiteAuditIssues({
        contractReport: nextContractReport,
        migrationReport: current.migrationReport,
      }),
    },
    summary: {
      kind: 'robots-txt',
      filename,
      detailEn: `${allowedRules}/${totalRules} crawler-path checks allowed · ${botLogReport.mismatchCount} log mismatches`,
      detailZh: `${allowedRules}/${totalRules} 项爬虫路径允许 · ${botLogReport.mismatchCount} 条日志偏差`,
    },
  };
}

export function applyLlmsTxtToBundle(
  current: DemoDatasetBundle,
  llmsTxt: string,
  filename = 'llms.txt',
): { bundle: DemoDatasetBundle; summary: LocalImportSummary } {
  const evaluated = evaluateLlmsTxtAgainstPages({
    llmsTxt,
    origin: current.domain,
    pages: current.contractReport.pages,
  });

  const nextContractReport = {
    ...current.contractReport,
    llmsTxtPresent: true,
    llmsTxtReport: evaluated.report,
  };

  return {
    bundle: {
      ...current,
      contractReport: nextContractReport,
      siteAuditIssues: buildSiteAuditIssues({
        contractReport: nextContractReport,
        migrationReport: current.migrationReport,
      }),
    },
    summary: {
      kind: 'llms-txt',
      filename,
      detailEn: `${evaluated.report.validCount}/${evaluated.report.totalLinks} valid navigation links`,
      detailZh: `${evaluated.report.validCount}/${evaluated.report.totalLinks} 条有效导航链接`,
    },
  };
}

export function applyBotLogsToBundle(
  current: DemoDatasetBundle,
  jsonlText: string,
  activeRobotsTxt: string,
  filename = 'bot-logs.jsonl',
): { bundle: DemoDatasetBundle; rows: BotAccessLogRow[]; summary: LocalImportSummary } {
  const rows = parseAccessLogJsonl(jsonlText);
  if (rows.length === 0) {
    throw new Error(`No access log rows found in ${filename}.`);
  }
  const botLogReport = analyzeBotLogs(activeRobotsTxt, rows, {
    analyzedAt: new Date().toISOString(),
  });

  return {
    bundle: {
      ...current,
      botLogRows: rows,
      botLogReport,
    },
    rows,
    summary: {
      kind: 'bot-logs-jsonl',
      filename,
      detailEn: `${botLogReport.matchedBotRows}/${botLogReport.totalLogRows} AI bot hits · ${botLogReport.mismatchCount} mismatches`,
      detailZh: `匹配 ${botLogReport.matchedBotRows}/${botLogReport.totalLogRows} 条 AI 爬虫请求 · ${botLogReport.mismatchCount} 条偏差`,
    },
  };
}

export function runLocalHtmlAudit(
  html: string,
  origin: string,
  filename = 'pasted-page.html',
): { result: SingleHtmlAuditResult; summary: LocalImportSummary } {
  const result = auditSingleHtmlString({ html, origin });
  return {
    result,
    summary: {
      kind: 'html',
      filename,
      detailEn: `${result.record.status} · title ${result.record.titleWidth}/60 cols · ${result.record.issues.length} issue(s)`,
      detailZh: `${result.record.status} · 标题 ${result.record.titleWidth}/60 列 · ${result.record.issues.length} 项问题`,
    },
  };
}

export function runLocalSitemapAudit(
  xml: string,
  current: DemoDatasetBundle,
  filename = 'sitemap.xml',
): { result: SitemapXmlAuditResult; summary: LocalImportSummary } {
  const knownRoutes = new Set(current.contractReport.pages.map((p) => p.route));
  const result = auditSitemapXmlString({
    xml,
    origin: current.domain,
    knownRoutes,
  });
  return {
    result,
    summary: {
      kind: 'sitemap-xml',
      filename,
      detailEn: `${result.validOriginUrls}/${result.totalUrls} valid URLs · ${result.foreignOriginUrls.length} foreign · ${result.duplicateUrls.length} duplicates`,
      detailZh: `${result.validOriginUrls}/${result.totalUrls} 条有效 URL · ${result.foreignOriginUrls.length} 条外域 · ${result.duplicateUrls.length} 条重复`,
    },
  };
}

export function createSampleGscCsv(lang: 'en' | 'zh'): string {
  if (lang === 'zh') {
    return [
      '热门查询,点击次数,展示次数,点击率,排名',
      '"Astro 个人博客框架 Fourfold",134,960,13.96%,2.0',
      '"DeepSeek Harness 多模型路由 fallback",98,810,12.10%,2.5',
      '"回国代理 搭建 VLESS Reality",48,680,7.06%,5.1',
      '"博客 AI 助手 RAG 检索方案",19,540,3.52%,11.3',
      '"评论系统指标怎么设计",12,470,2.55%,14.1',
      '"技术 SEO canonical 规范链接",45,420,10.71%,3.2',
      '"AI 时代核心竞争力 60分 80分",5,410,1.22%,2.3',
      '"SEO 和 GEO 区别 答案证据",31,380,8.16%,4.3',
      '"送礼怎样避免踩雷 提问框架",15,350,4.29%,10.6',
      '"AI Gateway 模型路由 成本治理",10,320,3.13%,15.4',
      '"免费股票历史行情数据 openbars",28,300,9.33%,3.7',
      '"cloudflare workers 边缘缓存 与 seo 抓取预算",2,230,0.87%,21.8',
    ].join('\n');
  }
  return [
    'Top queries,Clicks,Impressions,CTR,Position',
    '"astro static blog starter fourfold",146,1040,14.04%,1.9',
    '"deepseek harness multi-source model fallback router",112,880,12.73%,2.4',
    '"return to China proxy VLESS Reality setup",56,720,7.78%,5.0',
    '"AI assistant for a blog RAG retrieval",22,600,3.67%,11.1',
    '"data metrics for comment systems",14,530,2.64%,13.9',
    '"technical SEO checklist canonical tags",51,460,11.09%,2.9',
    '"human edge in the AI era 60 to 80",6,450,1.33%,2.2',
    '"SEO vs GEO AI search visibility",39,410,9.51%,4.2',
    '"how to choose gifts question framework",17,370,4.59%,10.3',
    '"what is an AI gateway model routing",11,330,3.33%,15.8',
    '"openbars free historical stock market data",30,310,9.68%,3.5',
    '"astro pagefind bilingual search indexing",3,250,1.20%,21.4',
  ].join('\n');
}
