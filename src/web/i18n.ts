export type UiLang = 'en' | 'zh';

export interface UiDictionary {
  pageTitle: string;
  editorialKicker: string;
  brandSubtitle: string;
  localActivePill: (count: number) => string;
  summaryCounts: (pages: number, queries: number, geoRuns: number) => string;
  darkMode: string;
  lightMode: string;
  langToggleLabel: string;
  importBar: {
    importBtn: string;
    dropHint: string;
    privacyNote: string;
    downloadSampleBtn: string;
    resetBtn: string;
    unsupportedFile: (name: string) => string;
    parseFailed: (name: string, msg: string) => string;
  };
  tabs: {
    geo: string;
    ledger: string;
    contract: string;
    experiments: string;
  };
  geo: {
    kpiMention: string;
    kpiMentionSub: (n: number, d: number) => string;
    kpiFoundIn: string;
    kpiFoundInSub: (n: number, d: number) => string;
    kpiCitation: string;
    kpiCitationSub: (n: number, d: number) => string;
    kpiClaimSupport: string;
    kpiClaimSupportSub: (n: number, d: number, citedPct: string) => string;
    kpiGhostGuard: string;
    ghostUnit: string;
    kpiGhostGuardSub: (blocked: number, excluded: number, verdict: string) => string;
    guardTitle: string;
    guardBody: (blocked: number, excluded: number) => string;
    matrixTitle: string;
    matrixSub: string;
    allEngines: (n: number) => string;
    allStates: (n: number) => string;
    searchPlaceholder: string;
    colPrompt: string;
    colEngine: string;
    colRuns: string;
    colStability: string;
    fanOutPrefix: string;
    inspectorTitle: string;
    inspectorSub: (id: string) => string;
    kCondition: string;
    kCoverageGuard: string;
    kTriLabel: string;
    kFanOut: string;
    kRetrievedUrls: string;
    kPinnedSha: string;
    kClaimHash: string;
    kSnapshotSha: string;
    kExpectedClaim: string;
    kObservedAnswer: string;
    presenceLabel: string;
    supportLabel: string;
    ghostBadge: string;
    matchesCurrent: string;
    staleSuffix: (sha: string) => string;
    noAnswerReturned: string;
    noFanOut: string;
    noRetrieved: string;
    queueTitle: (n: number) => string;
    queueSub: string;
    colId: string;
    colState: string;
    colReason: string;
    crawlerTitle: string;
    crawlerSub: string;
    colCrawlerUa: string;
    colCategory: string;
    colTargetPath: string;
    colCoverageState: string;
    colMatchedRule: string;
    allowedChecked: string;
    disallowedExcluded: string;
    botLogTitle: string;
    botLogSub: (matched: number, total: number, aligned: number, d200: number, waf: number) => string;
    botLogDisclaimer: string;
    colBot: string;
    colHits: string;
    col2xx: string;
    col403_429: string;
    colDisallowed200: string;
    colAllowedWaf: string;
    colVerdict: string;
    colTime: string;
    colPathStatus: string;
    colMismatchDetail: string;
    mismatchTableTitle: string;
    noMismatches: string;
    runLabel: (idx: number) => string;
    stabilityBlocked: (b: number, n: number) => string;
    stabilitySupported: (s: number, n: number) => string;
    stabilityFoundIn: (f: number) => string;
  };
  ledger: {
    kpiQueries: string;
    kpiQueriesSub: (imp: string, clicks: string) => string;
    kpiSprintLowCtr: string;
    kpiSprintLowCtrSub: (sprint: number, lowCtr: number) => string;
    kpiCannibalGap: string;
    kpiCannibalGapSub: (links: number, usefulRate: string) => string;
    kpiGenAi: string;
    kpiGenAiSub: (clicks: number) => string;
    posOmitted: string;
    genAiNoticeTitle: string;
    genAiNoticeBody: string;
    matrixTitle: (shown: number) => string;
    matrixSub: string;
    allOpps: (n: number) => string;
    flagSprint: (n: number) => string;
    flagLowCtr: (n: number) => string;
    flagCannibal: (n: number) => string;
    flagDeclining: (n: number) => string;
    flagNew: (n: number) => string;
    flagGap: (n: number) => string;
    flagLinkOpp: (n: number) => string;
    allLocales: string;
    searchPlaceholder: string;
    colQuery: string;
    colLoc: string;
    colImp: string;
    colCtr: string;
    colPos: string;
    colFlags: string;
    colOwningPage: string;
    noAnswerablePage: string;
    healthyBadge: string;
    gapBadge: string;
    gateTitle: string;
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
    genAiPanelTitle: string;
    genAiPanelSub: string;
    colSurface: string;
    colClicks: string;
    colSampleNote: string;
    posNA: string;
  };
  contract: {
    kpiPages: string;
    kpiPagesSub: (idx: number, noidx: number, sm: number) => string;
    kpiGate: string;
    kpiGateSub: (excl: number, errs: number) => string;
    kpiTitleOg: string;
    kpiTitleOgSub: string;
    kpiMigration: string;
    kpiMigrationSub: (tested: number, total: number, chains: number, conflicts: number) => string;
    matrixTitle: (n: number) => string;
    matrixSub: (origin: string) => string;
    allLocales: (n: number) => string;
    allStatuses: string;
    statusFail: (n: number) => string;
    statusPass: (n: number) => string;
    statusExcluded: string;
    colRoute: string;
    colStatus: string;
    colTitleCols: string;
    colHreflang: string;
    colSsrChars: string;
    colIssues: string;
    symLabel: string;
    asymLabel: string;
    cleanLabel: string;
    inspectorTitle: string;
    kTitle: (cols: number) => string;
    kCanonical: string;
    kSitemapRobots: string;
    kJsonLdH1: string;
    kOgBytes: string;
    kIssues: string;
    validWord: string;
    invalidWord: string;
    verifiedDims: (w: number, h: number) => string;
    allCleanMsg: string;
    migTitle: string;
    migSub: (passed: number, total: number) => string;
    colOldUrl: string;
    colNewUrl: string;
    colHops: string;
    colAuditNotes: string;
    llmsTitle: string;
    llmsNotFound: string;
    llmsNotice: string;
    llmsSummary: (valid: number, total: number, dead: number, noindex: number, canon: number) => string;
    colLlmsUrl: string;
    colLlmsRoute: string;
    colLlmsCanonical: string;
    colLlmsDetail: string;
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
  charts: {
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
  pageTitle: 'seo-geo-ledger — Evidence-First SEO & GEO Engineering Ledger',
  editorialKicker: 'Investigative Search & Citation Ledger',
  brandSubtitle: 'Evidence-first SEO & GEO audit ledger — browser-local GSC, crawler policy & replay verification',
  localActivePill: (count) => `Local Import (${count})`,
  summaryCounts: (pages, queries, geoRuns) => `${pages} pages · ${queries} queries · ${geoRuns} runs`,
  darkMode: 'Dark Mode',
  lightMode: 'Light Mode',
  langToggleLabel: '中文 / EN',
  importBar: {
    importBtn: 'Import Local Files',
    dropHint: 'Drop files here to re-evaluate live:',
    privacyNote: '100% browser-local · zero upload',
    downloadSampleBtn: 'Download Sample CSV',
    resetBtn: 'Reset Sample Data',
    unsupportedFile: (name) =>
      `Unrecognized file "${name}". Supported: GSC Queries.csv, robots.txt, llms.txt, or bot-logs.jsonl.`,
    parseFailed: (name, msg) => `Could not parse "${name}": ${msg}`,
  },
  tabs: {
    geo: 'GEO Evidence & Audit Guard',
    ledger: 'GSC & GenAI Ledger',
    contract: 'Page Contract & 301 Migration',
    experiments: 'Experiments, SRM & Triage',
  },
  geo: {
    kpiMention: 'Mention Rate (Checked)',
    kpiMentionSub: (n, d) => `${n}/${d} runs mentioned brand`,
    kpiFoundIn: 'Found-in (Uncited) Rate',
    kpiFoundInSub: (n, d) => `${n}/${d} retrieved without citation URL`,
    kpiCitation: 'Citation Rate (Checked)',
    kpiCitationSub: (n, d) => `${n}/${d} runs included source link`,
    kpiClaimSupport: 'Claim Support Rate',
    kpiClaimSupportSub: (n, d, citedPct) => `${n}/${d} checked (${citedPct} of cited)`,
    kpiGhostGuard: 'Ghost Citation & Guard',
    ghostUnit: 'ghost',
    kpiGhostGuardSub: (b, e, v) => `${b} WAF Blocked · ${e} robots Excluded · ${v}`,
    guardTitle: 'Audit Integrity Guard Active:',
    guardBody: (b, e) =>
      `No composite 0–100 score. Mention, Found-in (retrieved without citation), Citation, Claim Support, Ghost Citation, and Blocked/Unknown coverage are reported with explicit numerators and denominators. Blocked (${b}) and robots-Excluded (${e}) runs are physically prevented from coercing into Pass or 0.`,
    matrixTitle: 'Multi-Engine Repeat-Run Evidence Matrix (N = 3 trials/condition)',
    matrixSub: 'Click any trial chip (R1/R2/R3) to inspect fan-out queries, Found-in grounding URLs, and source-span SHA-256.',
    allEngines: (n) => `All Engines (${n})`,
    allStates: (n) => `All States (${n})`,
    searchPlaceholder: 'Search prompt, fan-out, or URL...',
    colPrompt: 'Prompt & Query Fan-Out',
    colEngine: 'Engine',
    colRuns: 'N=3 Repeat Runs',
    colStability: 'Stability',
    fanOutPrefix: 'Fan-out',
    inspectorTitle: 'Evidence & Provenance Inspector',
    inspectorSub: (id) => `Immutable snapshot binding for ${id}`,
    kCondition: 'Condition',
    kCoverageGuard: 'Coverage Guard',
    kTriLabel: 'Tri-Label State',
    kFanOut: 'Fan-Out Queries',
    kRetrievedUrls: 'Retrieved (Found-in)',
    kPinnedSha: 'Pinned Page SHA',
    kClaimHash: 'Claim Hash',
    kSnapshotSha: 'Snapshot SHA-256',
    kExpectedClaim: 'Expected Claim',
    kObservedAnswer: 'Observed Answer',
    presenceLabel: 'Presence',
    supportLabel: 'Support',
    ghostBadge: 'GhostCitation',
    matchesCurrent: '(matches current)',
    staleSuffix: (sha) => `→ current ${sha} (STALE)`,
    noAnswerReturned: 'No answer returned (blocked/empty)',
    noFanOut: 'None recorded',
    noRetrieved: 'None retrieved in grounding',
    queueTitle: (n) => `Human Revision Queue (${n} items)`,
    queueSub: 'Contradicted, Stale, GhostCited, and Blocked runs queued for review — never auto-mutated.',
    colId: 'ID',
    colState: 'State',
    colReason: 'Reason',
    crawlerTitle: 'RFC 9309 Crawler Policy Audit (Search vs Training vs User-Triggered)',
    crawlerSub: 'Evaluated across /en/docs/rate-limits/ and /enterprise/sla-pricing/ · Policy smoke check only (not IP-verified bot proof).',
    colCrawlerUa: 'Crawler UA',
    colCategory: 'Category',
    colTargetPath: 'Target Path',
    colCoverageState: 'Coverage State',
    colMatchedRule: 'Matched Rule',
    allowedChecked: 'Allowed (Checked)',
    disallowedExcluded: 'Disallowed (Excluded)',
    botLogTitle: 'AI Bot Server / CDN Access Log Analyzer',
    botLogSub: (matched, total, aligned, d200, waf) =>
      `${matched}/${total} matched bot requests · ${aligned} aligned · ${d200} disallowed still getting 200 · ${waf} allowed blocked by WAF 403/429`,
    botLogDisclaimer:
      'Compares robots.txt rules against actual HTTP status logs. Unverified UA headers are spoofable; confirm ASN/IP ranges or rDNS separately.',
    colBot: 'Bot UA',
    colHits: 'Hits',
    col2xx: '2xx',
    col403_429: '403/429',
    colDisallowed200: 'Disallowed → 200',
    colAllowedWaf: 'Allowed → WAF',
    colVerdict: 'Log Verdict',
    colTime: 'Time',
    colPathStatus: 'Path & HTTP',
    colMismatchDetail: 'Policy vs Actual Mismatch',
    mismatchTableTitle: 'Detected Policy-vs-Actual Mismatches',
    noMismatches: 'All observed bot requests match robots.txt rules.',
    runLabel: (idx) => `R${idx}`,
    stabilityBlocked: (b, n) => `Blocked ${b}/${n}`,
    stabilitySupported: (s, n) => `Supported ${s}/${n}`,
    stabilityFoundIn: (f) => `Found-in ${f}`,
  },
  ledger: {
    kpiQueries: 'Deduplicated Web Queries',
    kpiQueriesSub: (imp, clicks) => `${imp} imp · ${clicks} clicks (12 wks)`,
    kpiSprintLowCtr: 'Sprint & Low-CTR Flags',
    kpiSprintLowCtrSub: (sprint, lowCtr) => `${sprint} sprint (pos 8–20) · ${lowCtr} below half bucket median`,
    kpiCannibalGap: 'Cannibalization & Content Gaps',
    kpiCannibalGapSub: (links, rate) => `${links} internal link opps · Useful Page Rate: ${rate}`,
    kpiGenAi: 'Segregated GenAI Aggregate',
    kpiGenAiSub: (clicks) => `${clicks} clicks · Position: `,
    posOmitted: 'N/A (Omitted by API)',
    genAiNoticeTitle: 'Dec 2026 GSC GenAI API Boundary:',
    genAiNoticeBody:
      'Google Search Console GenAI aggregates (AI Overviews / AI Mode / Discover) omit average position and query-level prompt breakdown; Bing AI Performance provides sampled grounding queries only. GenAI surfaces stay strictly isolated from Web rank-bucket CTR math.',
    matrixTitle: (shown) => `Site-Calibrated Rank-Bucket CTR & Query Ledger (${shown} shown)`,
    matrixSub: 'Click any query row to inspect its 12-week trend, cannibalization split, and 3-Question Answerability Gate.',
    allOpps: (n) => `All Opportunities (${n})`,
    flagSprint: (n) => `Sprint pos 8–20 (${n})`,
    flagLowCtr: (n) => `Low-CTR (${n})`,
    flagCannibal: (n) => `Cannibalization (${n})`,
    flagDeclining: (n) => `Declining (${n})`,
    flagNew: (n) => `New (${n})`,
    flagGap: (n) => `Content Gaps (${n})`,
    flagLinkOpp: (n) => `Link Opps (${n})`,
    allLocales: 'All Locales',
    searchPlaceholder: 'Filter query or URL...',
    colQuery: 'Query',
    colLoc: 'Loc',
    colImp: 'Imp',
    colCtr: 'CTR',
    colPos: 'Pos',
    colFlags: 'Flags',
    colOwningPage: 'Owning Page',
    noAnswerablePage: 'No answerable page',
    healthyBadge: 'healthy',
    gapBadge: 'GAP',
    gateTitle: 'Query & 3-Question Answerability Gate',
    q1Demand: 'Q1 Demand',
    q2Coverage: 'Q2 Existing Doc',
    q3OwnerExit: 'Q3 Owner & Exit',
    observedUrls: 'Observed URLs',
    internalLinks: 'Internal Links',
    noLinkOpps: 'No missing internal link candidates',
    passBadge: 'PASS',
    failBadge: 'FAIL',
    newGapBadge: 'NEW GAP',
    coveredBadge: 'COVERED',
    blockedBadge: 'BLOCKED',
    genAiPanelTitle: 'Segregated GenAI & Bing AI Surfaces',
    genAiPanelSub: 'Aggregate clicks & impressions without fabricated rank positions.',
    colSurface: 'Surface',
    colClicks: 'Clicks',
    colSampleNote: 'Sample / Note',
    posNA: 'N/A',
  },
  contract: {
    kpiPages: 'Built Bilingual Pages Audited',
    kpiPagesSub: (idx, noidx, sm) => `${idx} indexable · ${noidx} noindex (${sm} sitemap URLs)`,
    kpiGate: 'Page Contract Gate',
    kpiGateSub: (excl, errs) => `${excl} Excluded · ${errs} contract error(s) caught pre-deploy`,
    kpiTitleOg: 'Title Width & OG Asset Gate',
    kpiTitleOgSub: 'CJK=2, ASCII=1 · OG image byte-size verified (1200×630)',
    kpiMigration: '301 Migration Coverage',
    kpiMigrationSub: (tested, total, chains, conflicts) =>
      `${tested}/${total} clean · ${chains} chain · ${conflicts} canonical conflict`,
    matrixTitle: (n) => `Static Build Page Contract Matrix (${n} pages)`,
    matrixSub: (origin) => `Origin: ${origin} · Click any route to inspect contract details.`,
    allLocales: (n) => `All Locales (${n})`,
    allStatuses: 'All Statuses',
    statusFail: (n) => `Fail (${n})`,
    statusPass: (n) => `Pass (${n})`,
    statusExcluded: 'Excluded / Noindex',
    colRoute: 'Route',
    colStatus: 'Status',
    colTitleCols: 'Title Cols',
    colHreflang: 'Hreflang',
    colSsrChars: 'SSR Chars',
    colIssues: 'Issues',
    symLabel: 'Symmetric',
    asymLabel: 'Asymmetric',
    cleanLabel: 'Clean',
    inspectorTitle: 'Route Contract Inspector',
    kTitle: (cols) => `Title (${cols} cols)`,
    kCanonical: 'Canonical',
    kSitemapRobots: 'Sitemap / Robots',
    kJsonLdH1: 'JSON-LD & H1',
    kOgBytes: 'OG Image Bytes',
    kIssues: 'Issues',
    validWord: 'valid',
    invalidWord: 'INVALID',
    verifiedDims: (w, h) => `${w}×${h} verified`,
    allCleanMsg: 'All pre-deploy Page Contract invariants pass.',
    migTitle: '301/308 Migration Replay & Chain Auditor',
    migSub: (passed, total) =>
      `${passed}/${total} clean 1-hop mappings · Catches chains, cycles & canonical drift.`,
    colOldUrl: 'Old URL',
    colNewUrl: 'New URL / Action',
    colHops: 'Hops',
    colAuditNotes: 'Audit Notes',
    llmsTitle: 'Optional llms.txt Navigation Hygiene Validator',
    llmsNotFound: 'No llms.txt present in dist/ (optional file).',
    llmsNotice: 'Navigation hygiene only — checks dist/ existence, non-noindex, and canonical URL match; never an AI citation guarantee.',
    llmsSummary: (valid, total, dead, noindex, canon) =>
      `${valid}/${total} valid · ${dead} dead link · ${noindex} noindex leak · ${canon} canonical mismatch`,
    colLlmsUrl: 'Linked URL',
    colLlmsRoute: 'Resolved Route',
    colLlmsCanonical: 'Canonical Target',
    colLlmsDetail: 'Hygiene Check',
  },
  experiments: {
    kpiSrm: 'SRM Chi-Square Gate',
    srmPassed: 'PASSED',
    srmBlocked: 'BLOCKED',
    srmSub: (obsPct, chi2, pVal) => `Split ${obsPct}% vs 50.0% · χ²=${chi2}, p=${pVal}`,
    kpiLag: 'Staggered Crawl & Index Lag',
    postIndexUnit: 'post-index',
    lagSub: (crawl, index, min) => `Crawl +${crawl}d · Index +${index}d · Min ${min}d`,
    kpiCuped: 'CUPED Uplift & Variance',
    cupedRefused: 'REFUSED',
    cupedBlockedSub: 'Blocked by pre-analysis SRM/version gate',
    cupedSub: (varRed, lo, hi) => `Variance -${varRed}% · 95% CI [+${lo}%, +${hi}%]`,
    kpiVerdict: 'Bounded Protocol Verdict',
    verdictSub: (owner, sha) => `Owner: ${owner} · Freeze SHA ${sha}`,
    contaminationLogPrefix: 'Contamination Log:',
    timelineTitle: 'Frozen 4-Timestamp Timeline & Daily Trajectory',
    colIntegrityCheck: 'Integrity Check',
    colStatus: 'Status',
    colDetail: 'Detail',
    frozenSpecSha: 'Frozen Spec SHA-256',
    verifiedBadge: 'VERIFIED',
    tamperedBadge: 'TAMPERED',
    versionRolloutMatch: 'Version Rollout Match',
    versionMinDetail: (pct) => `Minimum required ${pct} across treatment/control units.`,
    guardrailPrefix: 'Guardrail:',
    guardrailDetail: (maxPct, tMean, cMean) =>
      `Max allowed degradation +${maxPct}% (T=${tMean} vs C=${cMean})`,
    contaminationPrefix: 'Contamination:',
    sliceShare: (pct) => `${pct}% slice`,
    triageTitle: (id) => `Traffic Incident Triage (${id})`,
    triageSub: 'Strict 6-layer causation order preserving "checked_unchanged" negative evidence.',
    negEvidenceBadge: (n) => `${n} negative evidence`,
    primaryFinding: 'Primary Finding:',
    colLayer: 'Layer',
    colEvidence: 'Evidence',
    queueTitle: 'Idempotent Indexing & Submission Queue',
    queueSub: (retryPct, dlqPct) =>
      `Retry Rate: ${retryPct} · Dead-letter Rate: ${dlqPct} (acknowledged ≠ indexed)`,
    colUrl: 'URL',
    colErrorClass: 'Error Class',
  },
  charts: {
    geoAria: 'GEO observations breakdown by engine and evidence state',
    geoLegend: {
      Supported: 'Supported',
      Retrieved: 'Retrieved (Found-in)',
      Mentioned: 'Mentioned/Unverified',
      GhostCited: 'Ghost Cited',
      Stale: 'Stale SHA',
      Contradicted: 'Contradicted',
      Blocked: 'Blocked/Excluded',
      Unknown: 'NotMentioned',
    },
    ctrAria: 'Site-calibrated median CTR by rank bucket with low-CTR half-median cutoff',
    ctrLegend: 'Teal bar = site median CTR · Red dashed line = Low-CTR cutoff (< 0.5× bucket median)',
    ctrTooltip: (label, pct, count) => `${label}: median ${pct} (${count} queries)`,
    sparkAria: '12-week impressions trajectory',
    expAria: 'Frozen experiment staggered timeline comparing treatment, control, and indexed share',
    expDay: (d, date) => `Day ${d} (${date})`,
    expLegendBlocked: 'Solid = Treatment · Dashed = Control · Shaded Area = Indexed Page Share %',
    expLegendClean: 'Solid = Treatment · Dashed = Control · Shaded Area = Indexed Page Share %',
    expMarkers: {
      deployed_at: 'deployed_at',
      crawled_at: 'crawled_at',
      indexed_at: 'indexed_at',
      observed_at: 'observed_at',
      hotspot_spike: 'hotspot_spike',
    },
  },
};

const ZH_DICT: UiDictionary = {
  pageTitle: 'seo-geo-ledger — 证据优先的 SEO 与 GEO 工程台账',
  editorialKicker: '搜索与引用证据工程台账',
  brandSubtitle: '证据优先的 SEO 与 GEO 核验台账 —— 浏览器本地解析 GSC、爬虫策略与引用溯源',
  localActivePill: (count) => `已导入本地文件 (${count})`,
  summaryCounts: (pages, queries, geoRuns) => `${pages} 页面 · ${queries} 查询 · ${geoRuns} 回放`,
  darkMode: '深色模式',
  lightMode: '浅色模式',
  langToggleLabel: '中文 / EN',
  importBar: {
    importBtn: '导入本地文件',
    dropHint: '拖入文件即刻重算：',
    privacyNote: '100% 浏览器本地解析 · 零上传',
    downloadSampleBtn: '下载示例 CSV',
    resetBtn: '恢复示例数据',
    unsupportedFile: (name) =>
      `无法识别文件「${name}」。支持：GSC Queries.csv、robots.txt、llms.txt 或 bot-logs.jsonl。`,
    parseFailed: (name, msg) => `解析「${name}」失败：${msg}`,
  },
  tabs: {
    geo: 'GEO 证据与审计守卫',
    ledger: 'GSC 与 GenAI 台账',
    contract: '页面合同与 301 迁移',
    experiments: '实验、SRM 与分诊',
  },
  geo: {
    kpiMention: '品牌提及率（已核验）',
    kpiMentionSub: (n, d) => `${n}/${d} 轮回答提及品牌`,
    kpiFoundIn: '召回未引率 (Found-in)',
    kpiFoundInSub: (n, d) => `${n}/${d} 轮进入检索召回但未附引用链接`,
    kpiCitation: '链接引用率（已核验）',
    kpiCitationSub: (n, d) => `${n}/${d} 轮附带了来源 URL`,
    kpiClaimSupport: '主张支持率',
    kpiClaimSupportSub: (n, d, citedPct) => `${n}/${d} 已核验（占已引用回答的 ${citedPct}）`,
    kpiGhostGuard: '幽灵引用与拦截守卫',
    ghostUnit: '条幽灵引用',
    kpiGhostGuardSub: (b, e, v) => `${b} 条 WAF 拦截 · ${e} 条 robots 排除 · ${v}`,
    guardTitle: '审计完整性守卫已启用：',
    guardBody: (b, e) =>
      '禁用 0–100 复合总分。品牌提及、仅召回未引 (Found-in)、链接引用、主张支持、幽灵引用与拦截/未知覆盖度全部拆开输出精确分子分母。被 WAF 拦截（' +
      `${b}` +
      ' 条）及 robots 排除（' +
      `${e}` +
      ' 条）的样本在代码层物理阻断，绝不会被强行归为 Pass 或 0。',
    matrixTitle: '多引擎重复回放证据矩阵（每组固定条件 N = 3 轮）',
    matrixSub: '点击任意轮次芯片（R1/R2/R3）可查看子查询 Fan-Out、检索召回 URL 与来源片段 SHA-256 核验。',
    allEngines: (n) => `全部引擎 (${n})`,
    allStates: (n) => `全部状态 (${n})`,
    searchPlaceholder: '搜索提示词、Fan-Out 子查询或 URL...',
    colPrompt: '提示词与子查询 Fan-Out',
    colEngine: '引擎',
    colRuns: 'N=3 重复回放',
    colStability: '稳定性',
    fanOutPrefix: '子查询扩展',
    inspectorTitle: '单条证据与溯源检查器',
    inspectorSub: (id) => `证据 ${id} 的不可变快照绑定`,
    kCondition: '固定条件',
    kCoverageGuard: '覆盖守卫',
    kTriLabel: '三层证据状态',
    kFanOut: 'Fan-Out 子查询',
    kRetrievedUrls: '检索召回 URL',
    kPinnedSha: '绑定页面 SHA',
    kClaimHash: '主张哈希',
    kSnapshotSha: '快照 SHA-256',
    kExpectedClaim: '预期核验主张',
    kObservedAnswer: '模型回答摘录',
    presenceLabel: '出现层级',
    supportLabel: '证据支持',
    ghostBadge: '幽灵引用',
    matchesCurrent: '（与当前版本一致）',
    staleSuffix: (sha) => `→ 当前版本 ${sha}（已过期）`,
    noAnswerReturned: '无返回正文（被拦截或空响应）',
    noFanOut: '未记录子查询扩展',
    noRetrieved: '未在检索召回阶段命中目标页',
    queueTitle: (n) => `人工修订待审队列（${n} 项）`,
    queueSub: '事实矛盾、版本过期、幽灵引用与被拦截样本仅排队待审，绝不自动改写正文。',
    colId: '编号',
    colState: '状态',
    colReason: '入队原因',
    crawlerTitle: 'RFC 9309 爬虫策略审计（搜索抓取 vs 模型训练 vs 用户触发）',
    crawlerSub: '在 /en/docs/rate-limits/ 与 /enterprise/sla-pricing/ 上校验 · 仅作策略冒烟检查（不等同于官方 IP 段实名核验）。',
    colCrawlerUa: '爬虫 UA',
    colCategory: '类别',
    colTargetPath: '目标路径',
    colCoverageState: '覆盖状态',
    colMatchedRule: '命中规则',
    allowedChecked: '允许（已检查）',
    disallowedExcluded: '禁止（已排除）',
    botLogTitle: 'AI 爬虫服务端 / CDN 访问日志比对分析',
    botLogSub: (matched, total, aligned, d200, waf) =>
      `匹配 ${matched}/${total} 条爬虫请求 · ${aligned} 条策略一致 · ${d200} 条禁爬仍返回 200 · ${waf} 条放行却被 WAF 403/429 拦截`,
    botLogDisclaimer:
      '将 robots.txt 策略与真实 HTTP 状态日志比对。未核验 IP 的 User-Agent 可被伪造；确认真实爬虫流量仍需核对官方 ASN/IP 段或反向 DNS。',
    colBot: '爬虫 UA',
    colHits: '请求数',
    col2xx: '2xx 放行',
    col403_429: '403/429 拦截',
    colDisallowed200: '禁爬仍返 200',
    colAllowedWaf: '放行遭 WAF 拦',
    colVerdict: '日志判定',
    colTime: '时间',
    colPathStatus: '路径与状态码',
    colMismatchDetail: '策略与实测偏差说明',
    mismatchTableTitle: '策略与实测偏差明细',
    noMismatches: '所有观测到的爬虫请求均与 robots.txt 规则一致。',
    runLabel: (idx) => `R${idx}`,
    stabilityBlocked: (b, n) => `拦截 ${b}/${n}`,
    stabilitySupported: (s, n) => `支持 ${s}/${n}`,
    stabilityFoundIn: (f) => `召回未引 ${f}`,
  },
  ledger: {
    kpiQueries: '去重后 Web 查询词',
    kpiQueriesSub: (imp, clicks) => `${imp} 次展示 · ${clicks} 次点击（12 周）`,
    kpiSprintLowCtr: '冲刺词与低 CTR 异常',
    kpiSprintLowCtrSub: (sprint, lowCtr) => `${sprint} 条冲刺词（8–20 名）· ${lowCtr} 条低于同段中位数一半`,
    kpiCannibalGap: '内部蚕食与内容缺口',
    kpiCannibalGapSub: (links, rate) => `${links} 处内链机会 · 有效页面率: ${rate}`,
    kpiGenAi: '独立隔离 GenAI 聚合',
    kpiGenAiSub: (clicks) => `${clicks} 次点击 · 平均排名: `,
    posOmitted: 'N/A（官方 API 未提供）',
    genAiNoticeTitle: '2026 年 12 月 GSC GenAI API 边界：',
    genAiNoticeBody:
      'Google Search Console GenAI 聚合数据（AI Overviews / AI Mode / Discover）明确省略平均排名与提示词拆解；Bing AI Performance 仅提供采样接地短语。GenAI 表与 Web 排名段 CTR 基线严格隔离，绝不编造排名 0。',
    matrixTitle: (shown) => `站内排名分桶 CTR 基线与查询台账（当前显示 ${shown} 条）`,
    matrixSub: '点击任意查询词行，查看 12 周展示走势、多页面蚕食拆分与三问可回答性门禁。',
    allOpps: (n) => `全部机会 (${n})`,
    flagSprint: (n) => `冲刺词 8–20 名 (${n})`,
    flagLowCtr: (n) => `低点击率 (${n})`,
    flagCannibal: (n) => `内部蚕食 (${n})`,
    flagDeclining: (n) => `流量衰退 (${n})`,
    flagNew: (n) => `新出现词 (${n})`,
    flagGap: (n) => `内容缺口 (${n})`,
    flagLinkOpp: (n) => `内链机会 (${n})`,
    allLocales: '全部语言',
    searchPlaceholder: '筛选查询词或页面 URL...',
    colQuery: '查询词',
    colLoc: '语言',
    colImp: '展示',
    colCtr: '点击率',
    colPos: '排名',
    colFlags: '机会标记',
    colOwningPage: '归属页面',
    noAnswerablePage: '无满足可回答性页面',
    healthyBadge: '健康',
    gapBadge: '缺口',
    gateTitle: '查询详情与三问可回答性门禁',
    q1Demand: 'Q1 需求证据',
    q2Coverage: 'Q2 已有覆盖',
    q3OwnerExit: 'Q3 负责人与退场',
    observedUrls: 'GSC 观测 URL',
    internalLinks: '缺失内链建议',
    noLinkOpps: '暂无缺失的内链候选页面',
    passBadge: '通过',
    failBadge: '未过',
    newGapBadge: '新缺口',
    coveredBadge: '已覆盖',
    blockedBadge: '已阻断',
    genAiPanelTitle: '隔离存储的 GenAI 与 Bing AI 表现面',
    genAiPanelSub: '仅统计聚合点击与展示，绝不伪造平均排名。',
    colSurface: '搜索表面',
    colClicks: '点击',
    colSampleNote: '采样短语 / 边界说明',
    posNA: 'N/A',
  },
  contract: {
    kpiPages: '已审计双语静态页面',
    kpiPagesSub: (idx, noidx, sm) => `${idx} 个可索引 · ${noidx} 个 noindex（${sm} 个 Sitemap URL）`,
    kpiGate: '构建期页面合同门禁',
    kpiGateSub: (excl, errs) => `${excl} 个正常排除 · 上线前拦下 ${errs} 处合同错误`,
    kpiTitleOg: '标题列宽与 OG 图片门禁',
    kpiTitleOgSub: '中文按 2 列 / ASCII 按 1 列 · 实测 OG 图片字节宽高 (1200×630)',
    kpiMigration: '301 迁移映射覆盖率',
    kpiMigrationSub: (tested, total, chains, conflicts) =>
      `${tested}/${total} 条清洁映射 · ${chains} 条多跳链 · ${conflicts} 处 Canonical 冲突`,
    matrixTitle: (n) => `静态构建页面合同矩阵（${n} 页）`,
    matrixSub: (origin) => `目标站点：${origin} · 点击任意路由查看完整合同检查明细。`,
    allLocales: (n) => `全部语言 (${n})`,
    allStatuses: '全部状态',
    statusFail: (n) => `失败 (${n})`,
    statusPass: (n) => `通过 (${n})`,
    statusExcluded: '已排除 / Noindex',
    colRoute: '路由',
    colStatus: '状态',
    colTitleCols: '标题列宽',
    colHreflang: 'Hreflang',
    colSsrChars: 'SSR 字数',
    colIssues: '发现问题',
    symLabel: '双向对称',
    asymLabel: '缺少回指',
    cleanLabel: '通过',
    inspectorTitle: '路由合同检查详情',
    kTitle: (cols) => `标题（${cols} 列）`,
    kCanonical: '规范链接 Canonical',
    kSitemapRobots: 'Sitemap / Robots',
    kJsonLdH1: 'JSON-LD 与 H1',
    kOgBytes: 'OG 图片字节尺寸',
    kIssues: '错误明细',
    validWord: '有效',
    invalidWord: '无效',
    verifiedDims: (w, h) => `${w}×${h} 字节校验通过`,
    allCleanMsg: '所有上线前页面合同不变量均已通过。',
    migTitle: '301/308 重定向迁移与跳数审计',
    migSub: (passed, total) => `${passed}/${total} 条单跳清洁映射 · 拦截重定向链、死循环与规范链接漂移。`,
    colOldUrl: '旧 URL',
    colNewUrl: '目标 URL / 动作',
    colHops: '跳数',
    colAuditNotes: '审计说明',
    llmsTitle: '可选 llms.txt 导航卫生校验器',
    llmsNotFound: 'dist/ 中未包含可选文件 llms.txt。',
    llmsNotice: '仅作导航卫生校验 —— 检查链接在 dist/ 中真实存在、非 noindex 且匹配 canonical；绝不作为 AI 引用保证。',
    llmsSummary: (valid, total, dead, noindex, canon) =>
      `${valid}/${total} 有效 · ${dead} 条死链 · ${noindex} 条 noindex 泄露 · ${canon} 条 Canonical 不匹配`,
    colLlmsUrl: 'llms.txt 链接',
    colLlmsRoute: '解析路由',
    colLlmsCanonical: '目标 Canonical',
    colLlmsDetail: '卫生检查结果',
  },
  experiments: {
    kpiSrm: 'SRM 样本比例卡方门禁',
    srmPassed: '已通过',
    srmBlocked: '已阻断',
    srmSub: (obsPct, chi2, pVal) => `实测分组 ${obsPct}% vs 50.0% · χ²=${chi2}, p=${pVal}`,
    kpiLag: '错位抓取与索引延迟',
    postIndexUnit: '天（索引后）',
    lagSub: (crawl, index, min) => `抓取 +${crawl}天 · 索引 +${index}天 · 最少需 ${min}天`,
    kpiCuped: 'CUPED 净提升与方差缩减',
    cupedRefused: '拒绝计算',
    cupedBlockedSub: '已被前置 SRM / 版本一致性门禁阻断',
    cupedSub: (varRed, lo, hi) => `方差下降 ${varRed}% · 95% 置信区间 [+${lo}%, +${hi}%]`,
    kpiVerdict: '有限实验协议结论',
    verdictSub: (owner, sha) => `负责人：${owner} · 冻结哈希 ${sha}`,
    contaminationLogPrefix: '污染事件记录：',
    timelineTitle: '冻结四时间戳时间线与每日轨迹',
    colIntegrityCheck: '完整性检查项',
    colStatus: '状态',
    colDetail: '详情说明',
    frozenSpecSha: '冻结协议 SHA-256',
    verifiedBadge: '哈希校验通过',
    tamperedBadge: '协议已被篡改',
    versionRolloutMatch: '版本投放一致性',
    versionMinDetail: (pct) => `实验组与对照组最低要求一致率 ${pct}。`,
    guardrailPrefix: '护栏指标：',
    guardrailDetail: (maxPct, tMean, cMean) =>
      `允许最大恶化 +${maxPct}%（实验组=${tMean} vs 对照组=${cMean}）`,
    contaminationPrefix: '污染事件：',
    sliceShare: (pct) => `影响 ${pct}% 样本`,
    triageTitle: (id) => `流量事故分诊包 (${id})`,
    triageSub: '严格按六层因果顺序排查，显式保留“已检查且无变化”的负向证据。',
    negEvidenceBadge: (n) => `${n} 层负向证据`,
    primaryFinding: '核心定位结论：',
    colLayer: '排查层级',
    colEvidence: '核查证据',
    queueTitle: '幂等收录提交与索引状态队列',
    queueSub: (retryPct, dlqPct) => `重试率：${retryPct} · 死信率：${dlqPct}（已接收回执 ≠ 已收录）`,
    colUrl: '页面 URL',
    colErrorClass: '错误分类',
  },
  charts: {
    geoAria: '按 AI 引擎与证据状态划分的 GEO 回放分布图',
    geoLegend: {
      Supported: '证据支持',
      Retrieved: '仅召回未引',
      Mentioned: '提及/待核验',
      GhostCited: '幽灵引用',
      Stale: '版本过期',
      Contradicted: '事实矛盾',
      Blocked: '拦截/屏蔽',
      Unknown: '未提及',
    },
    ctrAria: '按排名分桶校准的站内中位数 CTR 与低点击率警戒线',
    ctrLegend: '青色柱 = 站内中位数 CTR · 红色虚线 = 低点击率阈值（< 同段中位数 0.5 倍）',
    ctrTooltip: (label, pct, count) => `${label}：中位数 ${pct}（${count} 条查询）`,
    sparkAria: '12 周展示量变化轨迹',
    expAria: '冻结实验四时间戳与实验组/对照组及已索引比例轨迹图',
    expDay: (d, date) => `第 ${d} 天 (${date})`,
    expLegendBlocked: '实线 = 实验组 · 虚线 = 对照组 · 浅蓝阴影 = 已索引页面占比 %',
    expLegendClean: '实线 = 实验组 · 虚线 = 对照组 · 浅蓝阴影 = 已索引页面占比 %',
    expMarkers: {
      deployed_at: '上线发布',
      crawled_at: '首次抓取',
      indexed_at: '完成索引',
      observed_at: '窗口观测',
      hotspot_spike: '热点污染峰值',
    },
  },
};

export function getDict(lang: UiLang): UiDictionary {
  return lang === 'zh' ? ZH_DICT : EN_DICT;
}

export function translateState(state: string, lang: UiLang): string {
  if (lang === 'en') return state;
  const map: Record<string, string> = {
    ClaimSupported: '证据支持',
    Retrieved: '召回未引',
    Mentioned: '仅提及',
    Cited: '已引用',
    GhostCited: '幽灵引用',
    Stale: '版本过期',
    Contradicted: '事实矛盾',
    Unverified: '待核验',
    Blocked: 'WAF 拦截',
    Excluded: 'robots 排除',
    Unknown: '未提及/未知',
    NotMentioned: '未提及',
    NotApplicable: '不适用',
    Checked: '已核验',
    COMPLETE: '完整',
    INCOMPLETE_OR_BLOCKED: '存在拦截/未完整覆盖',
    Pass: '通过',
    Fail: '失败',
    Adopt: '采纳上线',
    Extend: '延长观察',
    Rollback: '立即回滚',
    Refuted: '假设证伪',
    BlockedBySRM: 'SRM 阻断',
    checked_unchanged: '已核查无异常',
    anomaly_found: '发现异常',
    unchecked: '未核查',
    background_only: '仅作背景参考',
    validated: '已验证生效',
    indexed: '已索引',
    crawled: '已抓取',
    acknowledged: '仅收到回执',
    queued: '排队中',
    retry: '退避重试',
    dead_letter: '死信隔离',
    blocked: '状态阻断',
    search: '搜索爬虫',
    training: '训练爬虫',
    'user-triggered': '用户触发抓取',
    Aligned: '策略一致',
    DisallowedServed200: '禁爬仍返 200',
    AllowedWafBlocked: '放行遭 WAF 拦',
    MixedMismatch: '混合偏差',
    OriginError: '源站 5xx 错误',
    NoTraffic: '无日志流量',
    Valid: '有效',
    DeadLink: '死链缺失',
    NoindexLeak: 'Noindex 泄露',
    CanonicalMismatch: 'Canonical 不一致',
    ForeignOrigin: '外域链接',
    InvalidUrl: 'URL 格式无效',
    sprint: '冲刺词',
    'low-ctr': '低点击率',
    cannibalization: '内部蚕食',
    declining: '流量衰退',
    new: '新词',
    UPDATE_EXISTING: '更新现有页面',
    MERGE_EXISTING: '合并重复页面',
    CREATE_NEW_PAGE: '准予新建页面',
    RESEARCH_QUEUE: '挂起待补充规则',
    RETIRE_OR_REJECT: '明确拒绝/退场',
  };
  return map[state] ?? state;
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
