import { evaluateLlmsTxtAgainstPages } from '../audit/llms-core.ts';
import { analyzeBotLogs, parseAccessLogJsonl } from '../geo/bot-logs.ts';
import {
  auditRobotsPolicies,
  engineToSearchBot,
  evaluateRobotsForAgent,
  parseRobotsTxt,
  STANDARD_AI_AND_SEARCH_CRAWLERS,
} from '../geo/robots.ts';
import { buildLedgerReport, localeOf } from '../ledger/gsc-core.ts';
import { parseGscCsv } from '../ledger/gsc-core.ts';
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

export type LocalImportKind =
  | 'gsc-csv'
  | 'robots-txt'
  | 'llms-txt'
  | 'bot-logs-jsonl'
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
  if (lower.endsWith('.jsonl') || lower.endsWith('.ndjson')) {
    return 'bot-logs-jsonl';
  }
  if (lower.endsWith('.csv')) {
    return 'gsc-csv';
  }

  // Content sniffing fallback for arbitrarily named files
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
    (lower.endsWith('.txt') || lower.endsWith('.md')) &&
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
    .filter((p) => !p.noindex)
    .map((p) => {
      const slugWords = p.route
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

  return {
    bundle: {
      ...current,
      robotsTxt,
      geoReport,
      botLogReport,
      contractReport: {
        ...current.contractReport,
        robotsTxtPresent: true,
        robotsSitemapValid: hasSitemap,
      },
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

  return {
    bundle: {
      ...current,
      contractReport: {
        ...current.contractReport,
        llmsTxtPresent: true,
        llmsTxtReport: evaluated.report,
      },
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

export function createSampleGscCsv(lang: 'en' | 'zh'): string {
  if (lang === 'zh') {
    return [
      '热门查询,点击次数,展示次数,点击率,排名',
      '"api 限流 429 重试最佳实践",128,940,13.62%,2.1',
      '"webhook 签名校验 hmac-sha256",92,780,11.79%,2.6',
      '"oauth pkce 接入 S256 参数",41,610,6.72%,5.3',
      '"幂等键 重试退避 边缘节点策略",18,520,3.46%,11.4',
      '"网关 502 超时排查 生产环境",11,480,2.29%,14.2',
      '"数据库连接池 调优 事务模式",46,430,10.70%,3.1',
      '"saml 单点登录 配置 okta",6,410,1.46%,2.4',
      '"api key 轮换 最小权限",33,390,8.46%,4.2',
      '"typescript sdk 迁移 node 24",14,340,4.12%,10.8',
      '"sse 流式 断线重连 Last-Event-ID",9,310,2.90%,15.6',
      '"cdn 缓存 vary 隔离 分流",27,290,9.31%,3.8',
      '"边缘网关 mtls 双向认证 教程",2,240,0.83%,22.4',
    ].join('\n');
  }
  return [
    'Top queries,Clicks,Impressions,CTR,Position',
    '"api rate limit 429 retry-after",142,1020,13.92%,1.9',
    '"webhook signature verification hmac-sha256",108,860,12.56%,2.4',
    '"oauth pkce setup s256 challenge",54,710,7.61%,5.1',
    '"idempotency key retry backoff jitter",21,590,3.56%,11.2',
    '"gateway 502 timeout fix upstream",13,540,2.41%,13.8',
    '"database connection pooling serverless",52,470,11.06%,2.9',
    '"saml sso configuration okta metadata",7,460,1.52%,2.2',
    '"api key rotation zero downtime",38,410,9.27%,4.4',
    '"typescript sdk v4 migration esm",16,380,4.21%,10.4',
    '"sse streaming reconnect resume token",11,330,3.33%,16.1',
    '"cdn cache vary key surrogate",29,310,9.35%,3.5',
    '"grpc streaming backpressure guide",3,260,1.15%,21.7',
  ].join('\n');
}
