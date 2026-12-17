export type UiLang = 'en' | 'zh';

export interface UiDictionary {
  pageTitle: string;
  brandSubtitle: string;
  sampleTelemetryPill: string;
  localActivePill: (count: number) => string;
  darkMode: string;
  lightMode: string;
  langToggleLabel: string;
  resetBtn: string;
  importBtn: string;
  nav: {
    audit: string;
    performance: string;
    aiCrawlers: string;
    experiments: string;
    whyNotAi: string;
  };
  viewHeaders: {
    auditTitle: string;
    auditSub: string;
    performanceTitle: string;
    performanceSub: string;
    aiCrawlersTitle: string;
    aiCrawlersSub: string;
    experimentsTitle: string;
    experimentsSub: string;
    whyNotAiTitle: string;
    whyNotAiSub: string;
  };
  importBar: {
    unsupportedFile: (name: string) => string;
    parseFailed: (name: string, msg: string) => string;
  };
  siteAudit: {
    kpiCrawled: string;
    kpiCrawledSub: (realCount: number, fixtureCount: number) => string;
    kpiErrors: string;
    kpiErrorsSub: (issues: number, urls: number) => string;
    kpiWarnings: string;
    kpiWarningsSub: (issues: number, urls: number) => string;
    kpiNotices: string;
    kpiNoticesSub: (issues: number) => string;
    kpiHreflang: string;
    kpiHreflangSub: (sym: number, asym: number) => string;
    kpiSync: string;
    syncedLabel: string;
    mismatchLabel: string;
    kpiSyncSub: (sm: number) => string;
    issuesTitle: string;
    issuesSub: string;
    filterAll: (n: number) => string;
    filterErrors: (n: number) => string;
    filterWarnings: (n: number) => string;
    filterNotices: (n: number) => string;
    sevError: string;
    sevWarning: string;
    sevNotice: string;
    colSeverity: string;
    colIssue: string;
    colAffected: string;
    colPctCrawled: string;
    colAction: string;
    inspectFix: string;
    hideFix: string;
    affectedUrlsHeading: string;
    fixSnippetHeading: string;
    copyFix: string;
    copied: string;
    pasteTitle: string;
    pasteSub: string;
    pastePlaceholder: string;
    auditPastedBtn: string;
    uploadFilesBtn: string;
    sampleHtmlBtn: string;
    sampleRobotsBtn: string;
    sampleSitemapBtn: string;
    pasteEmptyError: string;
    pasteUnknownError: string;
    htmlResultTitle: (route: string) => string;
    sitemapResultTitle: string;
    crawledTableTitle: (n: number) => string;
    crawledTableSub: (origin: string) => string;
    allLocales: (n: number) => string;
    allStatuses: string;
    statusFail: (n: number) => string;
    statusPass: (n: number) => string;
    colRoute: string;
    colStatus: string;
    colTitleCols: string;
    colHreflang: string;
    colSsrChars: string;
    colIssues: string;
    symLabel: string;
    asymLabel: string;
    cleanLabel: string;
    migTitle: string;
    migSub: (passed: number, total: number, loops: number, chains: number) => string;
    colOldUrl: string;
    colNewUrl: string;
    colHops: string;
    colAuditNotes: string;
    llmsTitle: string;
    llmsSummary: (valid: number, total: number, dead: number, canon: number) => string;
    colLlmsUrl: string;
    colLlmsRoute: string;
    colLlmsCanonical: string;
    colLlmsDetail: string;
  };
  performance: {
    kpiClicks: string;
    kpiClicksSub: (queries: number) => string;
    kpiImpressions: string;
    kpiImpressionsSub: string;
    kpiCtr: string;
    kpiCtrSub: (lowCtr: number) => string;
    kpiPosition: string;
    kpiPositionSub: (sprint: number) => string;
    trendTitle: string;
    trendSub: string;
    ctrCurveTitle: string;
    ctrCurveSub: string;
    tabAll: (n: number) => string;
    tabSprint: (n: number) => string;
    tabLowCtr: (n: number) => string;
    tabCannibal: (n: number) => string;
    tabGap: (n: number) => string;
    importCsvBtn: string;
    downloadSampleBtn: string;
    resetBtn: string;
    allLocales: string;
    searchPlaceholder: string;
    colQuery: string;
    colLoc: string;
    colClicks: string;
    colImp: string;
    colCtr: string;
    colPos: string;
    colFlags: string;
    colOwningPage: string;
    noAnswerablePage: string;
    healthyBadge: string;
    gapBadge: string;
    detailTitle: string;
    q1Demand: string;
    q2Coverage: string;
    q3OwnerExit: string;
    observedUrls: string;
    internalLinks: string;
    noLinkOpps: string;
    passBadge: string;
    failBadge: string;
    newGapBadge: string;
    coveredBadge: string;
    blockedBadge: string;
    genAiTitle: string;
    genAiSub: string;
    colSurface: string;
    colSampleNote: string;
    posNA: string;
  };
  aiCrawlers: {
    botAccessTitle: string;
    botAccessSub: (matched: number, total: number, mismatches: number) => string;
    botDisclaimer: string;
    importRobotsBtn: string;
    importLogsBtn: string;
    colBot: string;
    colCategory: string;
    colRobotsRule: string;
    colHits: string;
    col200: string;
    col403_429: string;
    colMismatches: string;
    colStatus: string;
    mismatchTitle: string;
    noMismatches: string;
    colTime: string;
    colPathStatus: string;
    colDetail: string;
    kpiMention: string;
    kpiMentionSub: (n: number, d: number) => string;
    kpiRetrieved: string;
    kpiRetrievedSub: (n: number, d: number) => string;
    kpiCited: string;
    kpiCitedSub: (n: number, d: number) => string;
    kpiSupported: string;
    kpiSupportedSub: (n: number, d: number) => string;
    kpiBlocked: string;
    kpiBlockedSub: (b: number, e: number) => string;
    citationTitle: string;
    citationSub: string;
    allEngines: (n: number) => string;
    allStatuses: (n: number) => string;
    searchPlaceholder: string;
    colPrompt: string;
    colEngine: string;
    colTargetUrl: string;
    colVerificationStatus: string;
    colVersionSha: string;
    inspectorTitle: string;
    inspectorSub: (id: string) => string;
    kPrompt: string;
    kFanOut: string;
    kPinnedSha: string;
    kExpectedClaim: string;
    kObservedAnswer: string;
    matchesCurrent: string;
    staleSuffix: (sha: string) => string;
    noAnswerReturned: string;
    noFanOut: string;
  };
  experiments: {
    kpiSrm: string;
    srmPassed: string;
    srmBlocked: string;
    srmSub: (obsPct: string, chi2: string, pVal: string) => string;
    kpiLag: string;
    postIndexUnit: string;
    lagSub: (crawl: string, index: string, min: number) => string;
    kpiCuped: string;
    cupedRefused: string;
    cupedBlockedSub: string;
    cupedSub: (varRed: string, lo: string, hi: string) => string;
    kpiVerdict: string;
    verdictSub: (owner: string, sha: string) => string;
    contaminationLogPrefix: string;
    timelineTitle: string;
    colIntegrityCheck: string;
    colStatus: string;
    colDetail: string;
    frozenSpecSha: string;
    verifiedBadge: string;
    tamperedBadge: string;
    versionRolloutMatch: string;
    versionMinDetail: (pct: string) => string;
    guardrailPrefix: string;
    guardrailDetail: (maxPct: number, tMean: string, cMean: string) => string;
    contaminationPrefix: string;
    sliceShare: (pct: number) => string;
    triageTitle: (id: string) => string;
    triageSub: string;
    negEvidenceBadge: (n: number) => string;
    primaryFinding: string;
    colLayer: string;
    colEvidence: string;
    queueTitle: string;
    queueSub: (retryPct: string, dlqPct: string) => string;
    colUrl: string;
    colErrorClass: string;
  };
  whyNotAi: {
    introTitle: string;
    introBody: string;
    colCapability: string;
    colChatAi: string;
    colLedger: string;
    colLiveProof: string;
    rows: {
      capability: string;
      chatAi: string;
      ledger: string;
      proofLabel: string;
      proofTab: 'audit' | 'performance' | 'ai-crawlers' | 'experiments';
    }[];
    ctaAudit: string;
    ctaPerf: string;
  };
  charts: {
    gscTrendAria: string;
    gscClicksLabel: string;
    gscImpressionsLabel: string;
    geoAria: string;
    geoLegend: {
      Supported: string;
      Retrieved: string;
      Mentioned: string;
      GhostCited: string;
      Stale: string;
      Contradicted: string;
      Blocked: string;
      Unknown: string;
    };
    ctrAria: string;
    ctrLegend: string;
    ctrTooltip: (label: string, pct: string, count: number) => string;
    sparkAria: string;
    expAria: string;
    expDay: (d: number, date: string) => string;
    expLegendBlocked: string;
    expLegendClean: string;
    expMarkers: Record<string, string>;
  };
}

const EN_DICT: UiDictionary = {
  pageTitle: 'seo-geo-ledger — Technical SEO, GSC & AI Crawler Console',
  brandSubtitle: 'Local-first Site Audit, Search Console & AI log verification',
  sampleTelemetryPill: 'Sample Telemetry · liyuk.com',
  localActivePill: (count) => `Local Import (${count})`,
  darkMode: 'Dark',
  lightMode: 'Light',
  langToggleLabel: '中文 / EN',
  resetBtn: 'Reset Data',
  importBtn: 'Import Files',
  nav: {
    audit: 'Site Audit',
    performance: 'Search Performance',
    aiCrawlers: 'AI Crawlers & Citations',
    experiments: 'Experiments & Drops',
    whyNotAi: 'Why Not Just Ask AI?',
  },
  viewHeaders: {
    auditTitle: 'Site Audit',
    auditSub: '44 real public liyuk.com bilingual pages + 3 labeled staging PR fixtures · zero black-box 0–100 score',
    performanceTitle: 'Search Performance',
    performanceSub: 'GSC query opportunities, rank-bucket CTR curves & browser-local Queries.csv drop-in',
    aiCrawlersTitle: 'AI Crawlers & Citations',
    aiCrawlersSub: 'robots.txt policy vs Cloudflare CDN HTTP 200/403/429 logs & citation verification',
    experimentsTitle: 'Experiments & Drops',
    experimentsSub: 'Staggered crawl/index lag timeline, SRM chi-square gate & 6-step traffic-drop checklist',
    whyNotAiTitle: 'Why Not Just Ask ChatGPT / AI to Read My SEO?',
    whyNotAiSub: 'Five concrete engineering checks where chat prompts fail or hallucinate and deterministic code catches real bugs',
  },
  importBar: {
    unsupportedFile: (name) =>
      `Unsupported file "${name}". Drop HTML, robots.txt, sitemap.xml, llms.txt, Queries.csv, or bot-logs.jsonl.`,
    parseFailed: (name, msg) => `Could not parse "${name}": ${msg}`,
  },
  siteAudit: {
    kpiCrawled: 'Crawled URLs',
    kpiCrawledSub: (real, fix) => `${real} real liyuk.com + ${fix} staging fixtures`,
    kpiErrors: 'Errors',
    kpiErrorsSub: (issues, urls) => `${issues} issue types · ${urls} affected URLs`,
    kpiWarnings: 'Warnings',
    kpiWarningsSub: (issues, urls) => `${issues} issue types · ${urls} affected URLs`,
    kpiNotices: 'Notices',
    kpiNoticesSub: (issues) => `${issues} informational checks`,
    kpiHreflang: 'Hreflang Pairs',
    kpiHreflangSub: (sym, asym) => `${sym} symmetric · ${asym} missing return link`,
    kpiSync: 'Sitemap & robots.txt',
    syncedLabel: 'Synced',
    mismatchLabel: 'Mismatch',
    kpiSyncSub: (sm) => `${sm} sitemap URLs · robots.txt valid`,
    issuesTitle: 'Issues by Severity',
    issuesSub: 'Click any issue row to inspect affected URLs and copy the exact HTML, header, or redirect fix.',
    filterAll: (n) => `All Issues (${n})`,
    filterErrors: (n) => `Errors (${n})`,
    filterWarnings: (n) => `Warnings (${n})`,
    filterNotices: (n) => `Notices (${n})`,
    sevError: 'Error',
    sevWarning: 'Warning',
    sevNotice: 'Notice',
    colSeverity: 'Severity',
    colIssue: 'Issue',
    colAffected: 'Affected URLs',
    colPctCrawled: '% of Crawled',
    colAction: 'Drilldown',
    inspectFix: 'URLs & Fix',
    hideFix: 'Hide',
    affectedUrlsHeading: 'Affected URLs',
    fixSnippetHeading: 'Exact Fix Snippet',
    copyFix: 'Copy Fix',
    copied: 'Copied',
    pasteTitle: 'Instant Paste & Drop Local Auditor',
    pasteSub: 'Paste raw page HTML, robots.txt, sitemap.xml, or Queries.csv — or drag & drop local files. Runs 100% in your browser.',
    pastePlaceholder: 'Paste raw <!doctype html>..., User-agent: *..., <urlset>..., or GSC Queries.csv here...',
    auditPastedBtn: 'Audit Pasted Input',
    uploadFilesBtn: 'Upload Local Files',
    sampleHtmlBtn: 'Load Sample HTML Bug',
    sampleRobotsBtn: 'Load Sample robots.txt',
    sampleSitemapBtn: 'Load Sample sitemap.xml',
    pasteEmptyError: 'Paste HTML, robots.txt, sitemap.xml, or CSV text first.',
    pasteUnknownError: 'Could not detect input format. Try HTML (<html...), robots.txt (User-agent:), sitemap.xml (<urlset>), or GSC CSV.',
    htmlResultTitle: (route) => `Browser HTML Audit Result (${route})`,
    sitemapResultTitle: 'Browser Sitemap XML Audit Result',
    crawledTableTitle: (n) => `Crawled URLs Inspector (${n} pages)`,
    crawledTableSub: (origin) => `Origin: ${origin} · Inspect title visual width (CJK=2, ASCII=1), canonical, hreflang & SSR chars.`,
    allLocales: (n) => `All Locales (${n})`,
    allStatuses: 'All Statuses',
    statusFail: (n) => `Fail (${n})`,
    statusPass: (n) => `Pass (${n})`,
    colRoute: 'URL Path',
    colStatus: 'Status',
    colTitleCols: 'Title Cols',
    colHreflang: 'Hreflang',
    colSsrChars: 'SSR Chars',
    colIssues: 'Issues',
    symLabel: 'Symmetric',
    asymLabel: 'Asymmetric',
    cleanLabel: 'Clean',
    migTitle: '301/308 Redirect & Migration Rules',
    migSub: (passed, total, loops, chains) =>
      `${passed}/${total} clean 1-hop mappings · ${loops} loop · ${chains} multi-hop chain`,
    colOldUrl: 'Old URL',
    colNewUrl: 'Target / Action',
    colHops: 'Hops',
    colAuditNotes: 'Audit Notes',
    llmsTitle: 'llms.txt Link Hygiene Check',
    llmsSummary: (valid, total, dead, canon) =>
      `${valid}/${total} valid · ${dead} dead link · ${canon} canonical mismatch`,
    colLlmsUrl: 'Linked URL',
    colLlmsRoute: 'Resolved Route',
    colLlmsCanonical: 'Canonical Target',
    colLlmsDetail: 'Status Detail',
  },
  performance: {
    kpiClicks: 'Total Clicks',
    kpiClicksSub: (q) => `Across ${q} deduplicated queries (12 wks)`,
    kpiImpressions: 'Total Impressions',
    kpiImpressionsSub: 'Web search surface · sample liyuk.com telemetry',
    kpiCtr: 'Avg CTR',
    kpiCtrSub: (low) => `${low} queries below half of site rank-bucket median`,
    kpiPosition: 'Avg Position',
    kpiPositionSub: (sprint) => `${sprint} striking-distance queries (Pos 8–20)`,
    trendTitle: 'Search Performance Trend (12 Weeks)',
    trendSub: 'Weekly clicks & impressions across liyuk.com queries.',
    ctrCurveTitle: 'Site-Calibrated Median CTR by Rank Bucket',
    ctrCurveSub: 'Low-CTR flags trigger only below 0.5x your own site bucket median.',
    tabAll: (n) => `All Queries (${n})`,
    tabSprint: (n) => `Striking Distance · Pos 8–20 (${n})`,
    tabLowCtr: (n) => `Low-CTR Title Fixes (${n})`,
    tabCannibal: (n) => `Cannibalization (${n})`,
    tabGap: (n) => `Content Gaps (${n})`,
    importCsvBtn: 'Import Queries.csv',
    downloadSampleBtn: 'Download Sample CSV',
    resetBtn: 'Reset Sample',
    allLocales: 'All Locales',
    searchPlaceholder: 'Filter query or URL...',
    colQuery: 'Query',
    colLoc: 'Loc',
    colClicks: 'Clicks',
    colImp: 'Impressions',
    colCtr: 'CTR',
    colPos: 'Position',
    colFlags: 'Opportunity',
    colOwningPage: 'Target Page',
    noAnswerablePage: 'No matching page',
    healthyBadge: 'healthy',
    gapBadge: 'GAP',
    detailTitle: 'Query Detail & Answerability Check',
    q1Demand: 'Q1 Demand',
    q2Coverage: 'Q2 Page Coverage',
    q3OwnerExit: 'Q3 Owner & Exit',
    observedUrls: 'Observed URLs',
    internalLinks: 'Missing Internal Links',
    noLinkOpps: 'No missing internal links',
    passBadge: 'PASS',
    failBadge: 'FAIL',
    newGapBadge: 'NEW GAP',
    coveredBadge: 'COVERED',
    blockedBadge: 'BLOCKED',
    genAiTitle: 'Segregated GenAI Surfaces (AI Overviews / AI Mode / Bing AI)',
    genAiSub: 'GSC GenAI API slices omit average position & prompt breakdowns (shown as N/A, never rank 0).',
    colSurface: 'Surface',
    colSampleNote: 'Grounding Sample / Note',
    posNA: 'N/A',
  },
  aiCrawlers: {
    botAccessTitle: 'AI Crawler Policy vs CDN HTTP Status Logs',
    botAccessSub: (matched, total, mismatches) =>
      `${matched}/${total} matched bot requests · ${mismatches} policy-vs-HTTP mismatches detected`,
    botDisclaimer:
      'Compares liyuk.com robots.txt rules against HTTP status logs (200 / 403 / 429). Verify ASN/IP or reverse DNS before trusting User-Agent headers.',
    importRobotsBtn: 'Import robots.txt',
    importLogsBtn: 'Import .jsonl Logs',
    colBot: 'Bot UA',
    colCategory: 'Role',
    colRobotsRule: 'robots.txt Rule',
    colHits: 'Hits',
    col200: '200 OK',
    col403_429: '403 / 429',
    colMismatches: 'Mismatches',
    colStatus: 'Access Status',
    mismatchTitle: 'Detected Policy vs CDN Status Mismatches',
    noMismatches: 'All observed bot hits match robots.txt rules.',
    colTime: 'Time',
    colPathStatus: 'Path & HTTP',
    colDetail: 'Mismatch Detail',
    kpiMention: 'Mentioned',
    kpiMentionSub: (n, d) => `${n}/${d} checked runs`,
    kpiRetrieved: 'Retrieved (No Link)',
    kpiRetrievedSub: (n, d) => `${n}/${d} in grounding without link`,
    kpiCited: 'Cited with URL',
    kpiCitedSub: (n, d) => `${n}/${d} checked runs`,
    kpiSupported: 'Verified & Supported',
    kpiSupportedSub: (n, d) => `${n}/${d} checked runs`,
    kpiBlocked: 'WAF / Robots Blocked',
    kpiBlockedSub: (b, e) => `${b} HTTP 403/429 · ${e} robots excluded`,
    citationTitle: 'Citation Verification Log (N=3 Repeat Probes)',
    citationSub: 'Click any row to inspect fan-out queries, pinned page SHA, and answer excerpt.',
    allEngines: (n) => `All Engines (${n})`,
    allStatuses: (n) => `All Verdicts (${n})`,
    searchPlaceholder: 'Search prompt, URL, or fan-out...',
    colPrompt: 'Prompt & Query Fan-Out',
    colEngine: 'Engine',
    colTargetUrl: 'Target URL',
    colVerificationStatus: 'Verification Status',
    colVersionSha: 'Page SHA',
    inspectorTitle: 'Citation Evidence Detail',
    inspectorSub: (id) => `Run ${id}`,
    kPrompt: 'Prompt',
    kFanOut: 'Fan-Out Queries',
    kPinnedSha: 'Pinned Page SHA',
    kExpectedClaim: 'Expected Claim',
    kObservedAnswer: 'Observed Answer',
    matchesCurrent: '(current)',
    staleSuffix: (sha) => `(stale vs ${sha})`,
    noAnswerReturned: 'No response body returned (WAF 403 / robots excluded).',
    noFanOut: 'None recorded',
  },
  experiments: {
    kpiSrm: 'SRM Chi-Square Gate',
    srmPassed: 'PASSED',
    srmBlocked: 'BLOCKED',
    srmSub: (obsPct, chi2, pVal) => `Split ${obsPct}% vs 50.0% · χ²=${chi2}, p=${pVal}`,
    kpiLag: 'Crawl & Index Lag',
    postIndexUnit: 'post-index',
    lagSub: (crawl, index, min) => `Crawl +${crawl}d · Index +${index}d · Min ${min}d`,
    kpiCuped: 'CUPED Uplift',
    cupedRefused: 'BLOCKED',
    cupedBlockedSub: 'Refused until SRM & version checks pass',
    cupedSub: (varRed, lo, hi) => `Variance -${varRed}% · 95% CI [+${lo}%, +${hi}%]`,
    kpiVerdict: 'Verdict',
    verdictSub: (owner, sha) => `Owner: ${owner} · SHA ${sha}`,
    contaminationLogPrefix: 'Contamination:',
    timelineTitle: 'Staggered Deployment Lag Timeline (deployed → crawled → indexed → observed)',
    colIntegrityCheck: 'Pre-Analysis Check',
    colStatus: 'Status',
    colDetail: 'Detail',
    frozenSpecSha: 'Protocol Freeze SHA-256',
    verifiedBadge: 'VERIFIED',
    tamperedBadge: 'TAMPERED',
    versionRolloutMatch: 'Version Rollout Match',
    versionMinDetail: (pct) => `Minimum required ${pct} across treatment/control units.`,
    guardrailPrefix: 'Guardrail:',
    guardrailDetail: (maxPct, tMean, cMean) => `Max allowed +${maxPct}% (T=${tMean} vs C=${cMean})`,
    contaminationPrefix: 'Event:',
    sliceShare: (pct) => `${pct}% slice`,
    triageTitle: (id) => `6-Step Traffic-Drop Checklist (${id})`,
    triageSub: 'Ordered root-cause checklist preserving negative evidence ("Checked · No Anomaly").',
    negEvidenceBadge: (n) => `${n} clean checks`,
    primaryFinding: 'Root Cause:',
    colLayer: 'Checklist Step',
    colEvidence: 'Evidence',
    queueTitle: 'Submission & Indexing Queue',
    queueSub: (retryPct, dlqPct) => `Retry: ${retryPct} · Dead-letter: ${dlqPct} (acknowledged ≠ indexed)`,
    colUrl: 'URL',
    colErrorClass: 'Error Class',
  },
  whyNotAi: {
    introTitle: 'Asking ChatGPT to "audit my SEO" vs Deterministic Tooling',
    introBody:
      'LLMs are great for drafting copy or brainstorming titles, but asking a chat model to read your SEO fails on graph verification, crawl-block honesty, large CSV math, log reconciliation, and CI determinism.',
    colCapability: 'SEO Engineering Task',
    colChatAi: 'Asking ChatGPT / Claude in Chat',
    colLedger: 'seo-geo-ledger (Deterministic)',
    colLiveProof: 'Verify in This Console',
    rows: [
      {
        capability: '1. 200-Page Reciprocal hreflang Graph Validation',
        chatAi: 'You can only paste 1–2 URLs at a time. Chat AI assumes alternates are valid if <link rel="alternate"> looks syntactically right—missing broken backlinks across N×N pages.',
        ledger: 'Parses every built HTML file in dist/ and checks exact bidirectional zh-CN ↔ en ↔ x-default symmetry across the entire site graph.',
        proofLabel: 'See caught hreflang bug →',
        proofTab: 'audit',
      },
      {
        capability: '2. Honest Handling of robots.txt / WAF-Blocked Pages',
        chatAi: 'Benchmarked LLM SEO skills skip robots.txt or 403-blocked URLs and still output "Pass" or hallucinate missing schema tags.',
        ledger: 'Hard-locks 403/429 WAF and robots-excluded targets to Blocked / Excluded / Unknown. Never fabricates a Pass or 0–100 score.',
        proofLabel: 'See 403 WAF blocks →',
        proofTab: 'ai-crawlers',
      },
      {
        capability: '3. Site-Calibrated Median CTR Across 5,000+ GSC Rows',
        chatAi: 'Large GSC CSVs overflow chat context windows, trigger Python sandbox limits or timeouts, and rely on generic industry CTR curves while uploading private query logs.',
        ledger: 'Runs 100% locally in browser/Node memory across thousands of EN/ZH GSC rows, computes your own rank-bucket medians, and flags Low-CTR & Cannibalization.',
        proofLabel: 'Drop Queries.csv locally →',
        proofTab: 'performance',
      },
      {
        capability: '4. Reconciling CDN Bot HTTP 200/403 vs robots.txt',
        chatAi: 'Reading robots.txt alone tells AI "Allow: /" — completely blind to Cloudflare Bot Fight Mode returning HTTP 403/429 to PerplexityBot and ClaudeBot.',
        ledger: 'Joins RFC 9309 robots.txt path rules against raw CDN JSONL logs per bot UA to catch Disallowed → 200 and Allowed → WAF 403/429.',
        proofLabel: 'Inspect bot log mismatches →',
        proofTab: 'ai-crawlers',
      },
      {
        capability: '5. Deterministic CI Exit Codes & Experiment SRM Gates',
        chatAi: 'Chat outputs vary every run, cannot fail a GitHub Actions PR on exit code 1, and will happily call an A/B test winner even with 57/43 split leakage.',
        ledger: 'Exits with code 1 on HTML/migration/bot-log failures, runs Pearson χ² SRM before CUPED (exit 2 on SRM fail), and exposes read-only --mcp tools.',
        proofLabel: 'Inspect SRM block →',
        proofTab: 'experiments',
      },
    ],
    ctaAudit: 'Try Paste & Drop HTML Auditor',
    ctaPerf: 'Test Local Queries.csv Import',
  },
  charts: {
    gscTrendAria: 'Weekly clicks and impressions trend across 12 weeks',
    gscClicksLabel: 'Clicks',
    gscImpressionsLabel: 'Impressions',
    geoAria: 'AI citation verification distribution across engines',
    geoLegend: {
      Supported: 'Verified & Supported',
      Retrieved: 'Retrieved (No Link)',
      Mentioned: 'Mentioned · No Link',
      GhostCited: 'Cited · Unverified',
      Stale: 'Outdated Version',
      Contradicted: 'Contradicted',
      Blocked: 'Blocked',
      Unknown: 'Not Mentioned',
    },
    ctrAria: 'Site-calibrated median CTR by rank bucket',
    ctrLegend: 'Blue bar = site median CTR · Red line = Low-CTR cutoff (< 0.5x median)',
    ctrTooltip: (label, pct, count) => `${label}: median ${pct} (${count} queries)`,
    sparkAria: '12-week impressions sparkline',
    expAria: 'Experiment staggered lag timeline comparing treatment, control, and indexed share',
    expDay: (d, date) => `Day ${d} (${date})`,
    expLegendBlocked: 'Red = Treatment (SRM Blocked) · Dashed = Control · Shaded = Indexed %',
    expLegendClean: 'Green = Treatment · Dashed = Control · Shaded = Indexed %',
    expMarkers: {
      deployed_at: 'deployed',
      crawled_at: 'crawled',
      indexed_at: 'indexed',
      observed_at: 'observed',
      hotspot_spike: 'traffic spike',
    },
  },
};

const ZH_DICT: UiDictionary = {
  pageTitle: 'seo-geo-ledger — 技术 SEO、GSC 与 AI 爬虫工程控制台',
  brandSubtitle: '本地优先的技术体检、GSC 机会台账与爬虫日志核验',
  sampleTelemetryPill: '示例遥测 · liyuk.com',
  localActivePill: (count) => `已导入本地文件 (${count})`,
  darkMode: '深色',
  lightMode: '浅色',
  langToggleLabel: '中文 / EN',
  resetBtn: '恢复示例',
  importBtn: '导入文件',
  nav: {
    audit: '技术体检',
    performance: '搜索表现与机会',
    aiCrawlers: 'AI 爬虫与引用',
    experiments: '改版与掉量排查',
    whyNotAi: '为什么不直接问 AI？',
  },
  viewHeaders: {
    auditTitle: '技术体检（Site Audit）',
    auditSub: '44 个真实已发布 liyuk.com 双语页面 + 3 个标注清晰的 Staging PR 回归样本 · 无黑箱 0–100 评分',
    performanceTitle: '搜索表现与机会（Search Performance）',
    performanceSub: 'GSC 点击/展示趋势、站内排名分桶 CTR 曲线与 100% 浏览器本地 Queries.csv 导入',
    aiCrawlersTitle: 'AI 爬虫与引用（AI Crawlers & Citations）',
    aiCrawlersSub: 'robots.txt 规则 vs Cloudflare CDN HTTP 200/403/429 访问日志比对与引用内容核验',
    experimentsTitle: '改版与掉量排查（Experiments & Drops）',
    experimentsSub: '抓取/索引延迟时间线、SRM 卡方检验门禁与六步流量掉量排查清单',
    whyNotAiTitle: '为什么不直接让 ChatGPT 读 SEO？',
    whyNotAiSub: '五类聊天框 AI 不可靠或会直接幻觉、必须用确定性工程校验的真实场景对照',
  },
  importBar: {
    unsupportedFile: (name) =>
      `无法识别「${name}」。支持 HTML、robots.txt、sitemap.xml、llms.txt、Queries.csv 或 bot-logs.jsonl。`,
    parseFailed: (name, msg) => `解析「${name}」失败：${msg}`,
  },
  siteAudit: {
    kpiCrawled: '已扫描页面',
    kpiCrawledSub: (real, fix) => `${real} 个真实 liyuk.com + ${fix} 个测试样本`,
    kpiErrors: '错误（Errors）',
    kpiErrorsSub: (issues, urls) => `${issues} 类严重错误 · ${urls} 个受影响 URL`,
    kpiWarnings: '警告（Warnings）',
    kpiWarningsSub: (issues, urls) => `${issues} 类警告 · ${urls} 个受影响 URL`,
    kpiNotices: '提示（Notices）',
    kpiNoticesSub: (issues) => `${issues} 项说明性检查`,
    kpiHreflang: 'Hreflang 双语对称',
    kpiHreflangSub: (sym, asym) => `${sym} 组对称 · ${asym} 组缺少回指`,
    kpiSync: 'Sitemap 与 robots.txt',
    syncedLabel: '同步正常',
    mismatchLabel: '存在偏差',
    kpiSyncSub: (sm) => `${sm} 个 Sitemap URL · robots.txt 有效`,
    issuesTitle: '按严重度分组的问题清单（仿 Ahrefs Issues）',
    issuesSub: '点击任意问题行展开受影响 URL 明细，并一键复制可直接使用的 HTML / 重定向修复代码。',
    filterAll: (n) => `全部问题 (${n})`,
    filterErrors: (n) => `Errors (${n})`,
    filterWarnings: (n) => `Warnings (${n})`,
    filterNotices: (n) => `Notices (${n})`,
    sevError: 'Error',
    sevWarning: 'Warning',
    sevNotice: 'Notice',
    colSeverity: '级别',
    colIssue: '问题项',
    colAffected: '影响 URL 数',
    colPctCrawled: '占比',
    colAction: '操作',
    inspectFix: '查看 URL 与修复',
    hideFix: '收起',
    affectedUrlsHeading: '受影响 URL 明细',
    fixSnippetHeading: '直接修复代码片段',
    copyFix: '复制修复代码',
    copied: '已复制',
    pasteTitle: '浏览器本地粘贴 / 拖放即时审计器',
    pasteSub: '直接粘贴页面 HTML、robots.txt、sitemap.xml 或 Queries.csv —— 或拖入本地文件，100% 浏览器内存运行零上传。',
    pastePlaceholder: '在此粘贴 <!doctype html>...、User-agent: *...、<urlset>... 或 GSC Queries.csv 内容...',
    auditPastedBtn: '立即本地校验',
    uploadFilesBtn: '选择本地文件',
    sampleHtmlBtn: '填入示例 HTML 缺陷',
    sampleRobotsBtn: '填入示例 robots.txt',
    sampleSitemapBtn: '填入示例 sitemap.xml',
    pasteEmptyError: '请先粘贴 HTML、robots.txt、sitemap.xml 或 CSV 内容。',
    pasteUnknownError: '未能识别输入格式。请粘贴 HTML (<html...)、robots.txt (User-agent:)、sitemap.xml (<urlset>) 或 GSC CSV。',
    htmlResultTitle: (route) => `本地 HTML 页面校验结果 (${route})`,
    sitemapResultTitle: '本地 Sitemap XML 校验结果',
    crawledTableTitle: (n) => `已扫描页面明细表（${n} 页）`,
    crawledTableSub: (origin) => `站点域名：${origin} · 检查标题视觉列宽（中文=2, ASCII=1）、Canonical、Hreflang 与 SSR 字数。`,
    allLocales: (n) => `全部语言 (${n})`,
    allStatuses: '全部状态',
    statusFail: (n) => `失败 (${n})`,
    statusPass: (n) => `通过 (${n})`,
    colRoute: '路由路径',
    colStatus: '状态',
    colTitleCols: '标题列宽',
    colHreflang: 'Hreflang',
    colSsrChars: 'SSR 字数',
    colIssues: '问题标记',
    symLabel: '双向对称',
    asymLabel: '缺少回指',
    cleanLabel: '通过',
    migTitle: '301/308 重定向与迁移规则审计',
    migSub: (passed, total, loops, chains) =>
      `${passed}/${total} 条清洁单跳映射 · ${loops} 条死循环 · ${chains} 条多跳链`,
    colOldUrl: '旧 URL',
    colNewUrl: '目标 URL / 动作',
    colHops: '跳数',
    colAuditNotes: '审计结果',
    llmsTitle: 'llms.txt 导航链接卫生检查',
    llmsSummary: (valid, total, dead, canon) =>
      `${valid}/${total} 条有效 · ${dead} 条死链 · ${canon} 条 Canonical 不匹配`,
    colLlmsUrl: '链接 URL',
    colLlmsRoute: '解析路由',
    colLlmsCanonical: '目标 Canonical',
    colLlmsDetail: '检查详情',
  },
  performance: {
    kpiClicks: '总点击次数',
    kpiClicksSub: (q) => `覆盖 ${q} 条去重查询（12 周）`,
    kpiImpressions: '总展示次数',
    kpiImpressionsSub: 'Web 搜索展示 · 基于 liyuk.com 路由的示例遥测',
    kpiCtr: '平均点击率 (CTR)',
    kpiCtrSub: (low) => `${low} 条查询低于本站同排名段中位数一半`,
    kpiPosition: '平均排名',
    kpiPositionSub: (sprint) => `${sprint} 条冲刺词（第 8–20 名）`,
    trendTitle: '搜索表现趋势（12 周）',
    trendSub: '按周统计点击次数与展示次数变化。',
    ctrCurveTitle: '按排名分桶校准的站内中位数 CTR',
    ctrCurveSub: '低点击率异常仅在与本站同排名分桶中位数对比后触发。',
    tabAll: (n) => `全部查询 (${n})`,
    tabSprint: (n) => `冲刺词 · 8–20 名 (${n})`,
    tabLowCtr: (n) => `低 CTR 标题优化 (${n})`,
    tabCannibal: (n) => `内部蚕食 (${n})`,
    tabGap: (n) => `内容缺口 (${n})`,
    importCsvBtn: '导入 Queries.csv',
    downloadSampleBtn: '下载示例 CSV',
    resetBtn: '恢复示例',
    allLocales: '全部语言',
    searchPlaceholder: '筛选查询词或 URL...',
    colQuery: '查询词',
    colLoc: '语言',
    colClicks: '点击',
    colImp: '展示',
    colCtr: 'CTR',
    colPos: '排名',
    colFlags: '机会标记',
    colOwningPage: '归属页面',
    noAnswerablePage: '无匹配页面',
    healthyBadge: '健康',
    gapBadge: '缺口',
    detailTitle: '查询明细与三问可回答性检查',
    q1Demand: 'Q1 需求证据',
    q2Coverage: 'Q2 页面覆盖',
    q3OwnerExit: 'Q3 负责人与退场',
    observedUrls: 'GSC 观测 URL',
    internalLinks: '缺失内链建议',
    noLinkOpps: '暂无缺失内链',
    passBadge: '通过',
    failBadge: '未过',
    newGapBadge: '新缺口',
    coveredBadge: '已覆盖',
    blockedBadge: '已阻断',
    genAiTitle: '独立隔离的 GenAI 表现面（AI Overviews / AI Mode / Bing AI）',
    genAiSub: 'GSC GenAI API 不提供平均排名与单条 Prompt 拆解（显示 N/A，绝不伪造排名 0）。',
    colSurface: '搜索表面',
    colSampleNote: '采样短语 / 说明',
    posNA: 'N/A',
  },
  aiCrawlers: {
    botAccessTitle: 'AI 爬虫 robots.txt 策略 vs CDN 实测状态码',
    botAccessSub: (matched, total, mismatches) =>
      `匹配 ${matched}/${total} 条爬虫日志 · 发现 ${mismatches} 条策略与实测 HTTP 状态码偏差`,
    botDisclaimer:
      '将 liyuk.com 的 robots.txt 规则与 HTTP 访问日志（200 / 403 / 429）对账；确认真实爬虫流量需核对官方 ASN/IP 或反向 DNS。',
    importRobotsBtn: '导入 robots.txt',
    importLogsBtn: '导入 .jsonl 日志',
    colBot: '爬虫 UA',
    colCategory: '类型',
    colRobotsRule: 'robots.txt 规则',
    colHits: '请求数',
    col200: '200 放行',
    col403_429: '403 / 429',
    colMismatches: '偏差数',
    colStatus: '访问状态',
    mismatchTitle: '策略与 CDN 实测偏差明细',
    noMismatches: '所有观测到的爬虫请求均与 robots.txt 规则一致。',
    colTime: '时间',
    colPathStatus: '路径与状态码',
    colDetail: '偏差说明',
    kpiMention: '提及率',
    kpiMentionSub: (n, d) => `${n}/${d} 次已核验回放`,
    kpiRetrieved: '召回但未附链接',
    kpiRetrievedSub: (n, d) => `${n}/${d} 次进入检索召回`,
    kpiCited: '附带链接引用',
    kpiCitedSub: (n, d) => `${n}/${d} 次已核验回放`,
    kpiSupported: '已核验且支持',
    kpiSupportedSub: (n, d) => `${n}/${d} 次已核验回放`,
    kpiBlocked: 'WAF / robots 拦截',
    kpiBlockedSub: (b, e) => `${b} 次 HTTP 403/429 · ${e} 次 robots 排除`,
    citationTitle: 'AI 引用内容核验明细（N=3 次重复探测）',
    citationSub: '点击任意行查看子查询扩展、绑定页面 SHA 与回答摘录。',
    allEngines: (n) => `全部引擎 (${n})`,
    allStatuses: (n) => `全部核验状态 (${n})`,
    searchPlaceholder: '搜索问题、URL 或子查询...',
    colPrompt: '探测问题与子查询扩展',
    colEngine: 'AI 引擎',
    colTargetUrl: '目标页面',
    colVerificationStatus: '核验结论',
    colVersionSha: '页面版本',
    inspectorTitle: '引用证据详情',
    inspectorSub: (id) => `样本 ${id}`,
    kPrompt: '探测问题',
    kFanOut: '子查询扩展',
    kPinnedSha: '引用页面 SHA',
    kExpectedClaim: '核验事实基准',
    kObservedAnswer: '模型回答摘录',
    matchesCurrent: '(最新版本)',
    staleSuffix: (sha) => `(已过期，当前 ${sha})`,
    noAnswerReturned: '无回答正文（遭遇 WAF 403 或 robots 屏蔽）。',
    noFanOut: '无子查询记录',
  },
  experiments: {
    kpiSrm: 'SRM 样本比例检验',
    srmPassed: '通过',
    srmBlocked: '已阻断',
    srmSub: (obsPct, chi2, pVal) => `实测分流 ${obsPct}% vs 50.0% · χ²=${chi2}, p=${pVal}`,
    kpiLag: '抓取与索引延迟',
    postIndexUnit: '天（索引后）',
    lagSub: (crawl, index, min) => `抓取 +${crawl}天 · 索引 +${index}天 · 最少需 ${min}天`,
    kpiCuped: 'CUPED 净提升',
    cupedRefused: '拒绝输出',
    cupedBlockedSub: 'SRM 或版本一致性未过，物理阻断提升估算',
    cupedSub: (varRed, lo, hi) => `方差缩减 -${varRed}% · 95% CI [+${lo}%, +${hi}%]`,
    kpiVerdict: '实验结论',
    verdictSub: (owner, sha) => `负责人：${owner} · 冻结哈希 ${sha}`,
    contaminationLogPrefix: '污染记录：',
    timelineTitle: '错位发布延迟时间线（上线 → 抓取 → 索引 → 观测）',
    colIntegrityCheck: '前置完整性校验',
    colStatus: '状态',
    colDetail: '说明',
    frozenSpecSha: '实验协议冻结 SHA-256',
    verifiedBadge: '校验通过',
    tamperedBadge: '协议已篡改',
    versionRolloutMatch: '版本投放一致率',
    versionMinDetail: (pct) => `要求实验组与对照组版本一致率 >= ${pct}。`,
    guardrailPrefix: '护栏指标：',
    guardrailDetail: (maxPct, tMean, cMean) => `允许最大恶化 +${maxPct}%（实验组=${tMean} vs 对照组=${cMean}）`,
    contaminationPrefix: '异常事件：',
    sliceShare: (pct) => `影响 ${pct}%`,
    triageTitle: (id) => `六步流量掉量排查清单 (${id})`,
    triageSub: '按因果顺序排查，显式保留“已核查无异常”的负向证据。',
    negEvidenceBadge: (n) => `${n} 项无异常证据`,
    primaryFinding: '根因定位：',
    colLayer: '排查步骤',
    colEvidence: '核查证据',
    queueTitle: '收录提交与索引队列',
    queueSub: (retryPct, dlqPct) => `重试率：${retryPct} · 死信率：${dlqPct}（收到回执 ≠ 已收录）`,
    colUrl: '页面 URL',
    colErrorClass: '错误类型',
  },
  whyNotAi: {
    introTitle: '直接把网页丢给 ChatGPT 读 SEO vs 确定性工程工具',
    introBody:
      '大模型擅长润色文案或给标题起草建议，但用聊天框做技术 SEO 审计会在全站图谱校验、拦截诚实度、大表统计、日志对账和 CI 门禁上直接失灵。',
    colCapability: 'SEO 工程任务',
    colChatAi: '直接让 ChatGPT / Claude 读 SEO',
    colLedger: 'seo-geo-ledger（确定性本地校验）',
    colLiveProof: '在本控制台现场验证',
    rows: [
      {
        capability: '1. 200 页双向 hreflang 图谱对称性校验',
        chatAi: '一次只能贴 1–2 个 URL；只要单个页面里写了 <link rel="alternate"> 就会判对，完全发现不了跨页面漏掉回指链接的死角。',
        ledger: '扫描构建产物 dist/ 下全部 HTML，确定性验证 zh-CN ↔ en ↔ x-default 双向回指（如立刻抓出 Staging PR 漏掉回指）。',
        proofLabel: '查看抓出的 hreflang 缺陷 →',
        proofTab: 'audit',
      },
      {
        capability: '2. 诚实处理 robots.txt / WAF 拦截页（拒绝幻觉通过）',
        chatAi: '公开基准测试表明，LLM SEO 技能遇到 robots.txt 或 403 拦截时会跳过抓取，然后靠猜测编造 Schema 缺失或直接给 Pass。',
        ledger: '将 403/429 WAF 和 robots 排除的页面锁死为 Blocked / Excluded，绝不伪造 Pass 或虚荣总分。',
        proofLabel: '查看 WAF 403 拦截记录 →',
        proofTab: 'ai-crawlers',
      },
      {
        capability: '3. 基于 5,000+ 行 GSC 数据计算本站分桶 CTR（零上传）',
        chatAi: 'GSC 导出大表直接撑爆上下文窗口，只能用行业泛化经验值拍脑袋，还会把私有搜索日志上传给第三方云端。',
        ledger: '100% 在本地浏览器/Node 内存遍历数千行中英文 GSC 数据，按本站各排名段中位数精准筛出低 CTR 标题与蚕食词。',
        proofLabel: '本地拖入 Queries.csv →',
        proofTab: 'performance',
      },
      {
        capability: '4. 比对 CDN 爬虫实测 200/403 与 robots.txt 策略偏差',
        chatAi: '只看 robots.txt 文本看见 Allow: / 就以为放行成功，完全不知道 Cloudflare WAF 正在对 PerplexityBot 和 ClaudeBot 返回 403/429。',
        ledger: '把 RFC 9309 robots.txt 规则与 CDN JSONL 访问日志逐行关联，揪出禁爬仍返 200 和放行遭 WAF 拦截的真实偏差。',
        proofLabel: '查看爬虫日志偏差表 →',
        proofTab: 'ai-crawlers',
      },
      {
        capability: '5. 确定性 CI 退出码门禁与实验 SRM 卡方阻断',
        chatAi: '每次问答输出都不稳定，无法在 GitHub Actions 里以退出码 1 阻断 PR，还会在分流比例失衡（57/43）时直接宣布实验获胜。',
        ledger: '发现合同/重定向/爬虫偏差直接 exit 1 拦住合并；实验必须先过 Pearson χ² SRM 检验再算 CUPED；提供只读 --mcp 让 AI 读取确定性事实。',
        proofLabel: '查看 SRM 阻断案例 →',
        proofTab: 'experiments',
      },
    ],
    ctaAudit: '打开页面 HTML 本地校验器',
    ctaPerf: '测试本地导入 Queries.csv',
  },
  charts: {
    gscTrendAria: '12 周点击与展示变化趋势图',
    gscClicksLabel: '点击次数',
    gscImpressionsLabel: '展示次数',
    geoAria: '按 AI 引擎划分的引用核验状态分布',
    geoLegend: {
      Supported: '已核验且支持',
      Retrieved: '召回未附链',
      Mentioned: '提及·无链接',
      GhostCited: '附链未佐证',
      Stale: '引用过期版本',
      Contradicted: '事实矛盾',
      Blocked: '被拦截',
      Unknown: '未提及',
    },
    ctrAria: '按排名分桶校准的站内中位数 CTR',
    ctrLegend: '蓝色柱 = 站内中位数 CTR · 红色虚线 = 低 CTR 阈值（< 0.5 倍中位数）',
    ctrTooltip: (label, pct, count) => `${label}：中位数 ${pct}（${count} 条查询）`,
    sparkAria: '12 周展示量走势',
    expAria: '实验错位延迟时间线图',
    expDay: (d, date) => `第 ${d} 天 (${date})`,
    expLegendBlocked: '红线 = 实验组（SRM 已阻断）· 虚线 = 对照组 · 浅蓝阴影 = 已索引比例 %',
    expLegendClean: '绿线 = 实验组 · 虚线 = 对照组 · 浅蓝阴影 = 已索引比例 %',
    expMarkers: {
      deployed_at: '上线发布',
      crawled_at: '首次抓取',
      indexed_at: '完成索引',
      observed_at: '窗口观测',
      hotspot_spike: '流量突发峰值',
    },
  },
};

export function getDict(lang: UiLang): UiDictionary {
  return lang === 'zh' ? ZH_DICT : EN_DICT;
}

export function translateState(state: string, lang: UiLang): string {
  const enMap: Record<string, string> = {
    ClaimSupported: 'Verified & Supported',
    Stale: 'Cited Outdated Version',
    Mentioned: 'Mentioned · No Link',
    Retrieved: 'Mentioned · No Link',
    Unverified: 'Mentioned · No Link',
    GhostCited: 'Cited · Unverified',
    Contradicted: 'Contradicted Claim',
    Blocked: 'Blocked',
    Excluded: 'Blocked',
    Unknown: 'Not Mentioned',
    NotMentioned: 'Not Mentioned',
    Aligned: 'Aligned',
    DisallowedServed200: 'Disallowed → 200',
    AllowedWafBlocked: 'WAF 403/429',
    MixedMismatch: 'Mixed Mismatch',
    OriginError: 'Origin 5xx',
    NoTraffic: 'No Traffic',
    checked_unchanged: 'Checked · No Anomaly',
    anomaly_found: 'Anomaly Found',
    unchecked: 'Unchecked',
    background_only: 'Background Only',
    COMPLETE: 'Complete',
    INCOMPLETE_OR_BLOCKED: 'Incomplete (Blocked)',
  };

  const zhMap: Record<string, string> = {
    ClaimSupported: '已核验且支持',
    Stale: '引用过期版本',
    Mentioned: '提及 · 无链接',
    Retrieved: '提及 · 无链接',
    Unverified: '提及 · 无链接',
    GhostCited: '附链 · 未佐证',
    Contradicted: '事实矛盾',
    Blocked: '被拦截',
    Excluded: '被拦截',
    Unknown: '未提及',
    NotMentioned: '未提及',
    NotApplicable: '不适用',
    Checked: '已核验',
    COMPLETE: '完整',
    INCOMPLETE_OR_BLOCKED: '存在拦截',
    Pass: '通过',
    Fail: '失败',
    Adopt: '采纳上线',
    Extend: '延长观察',
    Rollback: '回滚',
    Refuted: '假设证伪',
    BlockedBySRM: 'SRM 阻断',
    checked_unchanged: '已检查 · 无异常',
    anomaly_found: '发现异常',
    unchecked: '未检查',
    background_only: '仅背景参考',
    validated: '已验证',
    indexed: '已索引',
    crawled: '已抓取',
    acknowledged: '已收回执',
    queued: '排队中',
    retry: '退避重试',
    dead_letter: '死信',
    blocked: '已阻断',
    search: '搜索爬虫',
    training: '训练爬虫',
    'user-triggered': '用户触发',
    Aligned: '规则一致',
    DisallowedServed200: '禁爬仍返 200',
    AllowedWafBlocked: '遭 WAF 403/429',
    MixedMismatch: '混合偏差',
    OriginError: '源站 5xx',
    NoTraffic: '无流量',
    Valid: '有效',
    DeadLink: '死链',
    NoindexLeak: 'Noindex 泄露',
    CanonicalMismatch: 'Canonical 冲突',
    ForeignOrigin: '外域链接',
    InvalidUrl: '格式无效',
    sprint: '冲刺词',
    'low-ctr': '低点击率',
    cannibalization: '内部蚕食',
    declining: '流量下滑',
    new: '新词',
    UPDATE_EXISTING: '更新现有页面',
    MERGE_EXISTING: '合并重复页面',
    CREATE_NEW_PAGE: '准予新建页面',
    RESEARCH_QUEUE: '待补充规则',
    RETIRE_OR_REJECT: '拒绝/退场',
  };

  if (lang === 'en') return enMap[state] ?? state;
  return zhMap[state] ?? state;
}

export function translateTriageLayer(id: string, defaultLabel: string, lang: UiLang): string {
  if (lang === 'en') return defaultLabel;
  const map: Record<string, string> = {
    deployments_config: '1. 发布与路由配置变更',
    http_5xx_dns_cdn: '2. HTTP 5xx / DNS / CDN 边缘状态',
    robots_canonical_sitemap: '3. Robots / Canonical / Sitemap 边界',
    crawl_and_index: '4. 抓取与索引收录状态',
    traffic_slices: '5. 页面 / 国家 / 设备维度切片',
    search_status_background: '6. 官方 Search Status 背景对照',
  };
  return map[id] ?? defaultLabel;
}
