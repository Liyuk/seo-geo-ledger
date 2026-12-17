// Shared domain types for seo-geo-ledger across CLI, core modules, tests, and web UI.

export type LocaleCode = 'zh-CN' | 'en';

// ---------------------------------------------------------------------------
// 1. Tri-Label GEO Evidence State Machine & Audit Integrity Guard
// ---------------------------------------------------------------------------

export type CoverageState =
  | 'Checked'
  | 'Blocked'
  | 'Excluded'
  | 'Unknown'
  | 'NotApplicable';

export type PresenceState = 'NotMentioned' | 'Retrieved' | 'Mentioned' | 'Cited';

export type ClaimSupportState =
  | 'ClaimSupported'
  | 'Contradicted'
  | 'Unverified'
  | 'Stale'
  | 'NotApplicable';

export type EvidenceLifecycleState =
  | 'Unknown'
  | 'Retrieved'
  | 'Mentioned'
  | 'Cited'
  | 'GhostCited'
  | 'ClaimSupported'
  | 'Contradicted'
  | 'Unverified'
  | 'Stale'
  | 'RevisionQueued'
  | 'Rechecked'
  | 'Blocked';

export type GeoErrorType =
  | 'none'
  | 'entity'
  | 'freshness'
  | 'scope'
  | 'source'
  | 'action'
  | 'access_blocked';

export type CrawlerCategory = 'search' | 'training' | 'user-triggered';

export interface GeoCrawlerRuleResult {
  userAgent: string;
  category: CrawlerCategory;
  path: string;
  allowed: boolean;
  matchedRule: string;
  coverageState: CoverageState;
  verificationNote: string;
}

export type BotLogMismatchType =
  | 'ALIGNED'
  | 'DISALLOWED_BOT_SERVED_200'
  | 'ALLOWED_BOT_WAF_BLOCKED'
  | 'ALLOWED_BOT_ORIGIN_ERROR';

export interface BotAccessLogRow {
  timestamp: string;
  userAgent: string;
  path: string;
  status: number;
  ip?: string;
  asn?: string;
  ipVerified?: boolean;
}

export interface BotLogMismatchRecord {
  timestamp: string;
  userAgent: string;
  matchedBot: string;
  category: CrawlerCategory;
  path: string;
  status: number;
  robotsAllowed: boolean;
  matchedRule: string;
  mismatchType: Exclude<BotLogMismatchType, 'ALIGNED'>;
  severity: 'error' | 'warning';
  ip: string | null;
  asn: string | null;
  ipVerified: boolean;
  detail: string;
}

export interface BotLogSummary {
  userAgent: string;
  category: CrawlerCategory;
  totalHits: number;
  alignedHits: number;
  status2xx: number;
  status403_429: number;
  status5xx: number;
  disallowedServed200: number;
  allowedWafBlocked: number;
  originErrors: number;
  verdict:
    | 'Aligned'
    | 'DisallowedServed200'
    | 'AllowedWafBlocked'
    | 'MixedMismatch'
    | 'OriginError'
    | 'NoTraffic';
}

export interface BotLogAuditReport {
  analyzedAt: string;
  totalLogRows: number;
  matchedBotRows: number;
  alignedCount: number;
  mismatchCount: number;
  disallowedServed200Count: number;
  allowedWafBlockedCount: number;
  originErrorCount: number;
  disclaimer: string;
  byBot: BotLogSummary[];
  mismatches: BotLogMismatchRecord[];
}

export interface GeoSourcePageRecord {
  url: string;
  versionSha: string;
  lastUpdated: string;
  passages: string[];
}

export interface GeoObservationInput {
  prompt_id: string;
  prompt_text: string;
  query_set_version: string;
  engine: string;
  model_version: string;
  locale: LocaleCode;
  region: string;
  run_idx: number;
  run_at: string;
  target_url: string;
  page_version_sha: string;
  brand_mentioned: boolean;
  citation_url?: string | null;
  fan_out_queries?: string[];
  fanOutQueries?: string[];
  retrieved_urls?: string[];
  found_in_grounding?: boolean;
  expected_claim: string;
  source_span?: string | null;
  answer_excerpt: string;
  claim_verdict?: 'ClaimSupported' | 'Contradicted' | 'Unverified';
  http_status?: number;
  blocked_reason?: string;
  error_type?: GeoErrorType;
  mode?: 'offline-replay' | 'byok-api' | 'consumer-surface-unverified';
  evidence_id?: string;
}

export interface GeoObservationRecord {
  prompt_id: string;
  prompt_text: string;
  query_set_version: string;
  engine: string;
  model_version: string;
  locale: LocaleCode;
  region: string;
  run_idx: number;
  run_at: string;
  target_url: string;
  page_version_sha: string;
  current_page_version_sha: string | null;
  coverageState: CoverageState;
  presence: PresenceState;
  claimSupport: ClaimSupportState;
  ghostCitation: boolean;
  lifecycleState: EvidenceLifecycleState;
  brandMentioned: boolean;
  citation_url: string | null;
  fanOutQueries: string[];
  retrievedUrls: string[];
  foundInGrounding: boolean;
  foundInUncited: boolean;
  evidence_id: string;
  expected_claim: string;
  source_span: string | null;
  answer_excerpt: string;
  claim_hash: string;
  evidence_snapshot_sha256: string;
  error_type: GeoErrorType;
  mode: 'offline-replay' | 'byok-api' | 'consumer-surface-unverified';
  blocked_reason: string | null;
}

export interface GeoRatioMetric {
  numerator: number;
  denominator: number;
  rate: number;
  label: string;
}

export interface GeoPromptConditionSummary {
  prompt_id: string;
  prompt_text: string;
  engine: string;
  model_version: string;
  locale: LocaleCode;
  target_url: string;
  repeatN: number;
  insufficientRepeats: boolean;
  checkedRuns: number;
  blockedRuns: number;
  mentionRuns: number;
  foundInRuns: number;
  citedRuns: number;
  supportedRuns: number;
  contradictedRuns: number;
  staleRuns: number;
  unverifiedRuns: number;
  ghostRuns: number;
  fanOutQueries: string[];
  stabilityLabel: string;
  observations: GeoObservationRecord[];
}

export interface GeoRevisionQueueItem {
  evidence_id: string;
  prompt_id: string;
  engine: string;
  run_idx: number;
  target_url: string;
  lifecycleState: EvidenceLifecycleState;
  claimSupport: ClaimSupportState;
  error_type: GeoErrorType;
  reason: string;
  page_version_sha: string;
  current_page_version_sha: string | null;
}

export interface GeoEvaluationReport {
  compositeScoreDisabled: true;
  policyStatement: string;
  overallCoverageVerdict: 'COMPLETE' | 'INCOMPLETE_OR_BLOCKED';
  totalRuns: number;
  checkedRuns: number;
  blockedRuns: number;
  excludedRuns: number;
  unknownRuns: number;
  minRepeatsEnforced: number;
  insufficientRepeatConditions: number;
  metrics: {
    mentionRate: GeoRatioMetric;
    foundInRate: GeoRatioMetric;
    citationRate: GeoRatioMetric;
    claimSupportRate: GeoRatioMetric;
    citedSupportRate: GeoRatioMetric;
    ghostCitationRate: GeoRatioMetric;
  };
  conditions: GeoPromptConditionSummary[];
  observations: GeoObservationRecord[];
  revisionQueue: GeoRevisionQueueItem[];
  crawlerAudit: GeoCrawlerRuleResult[];
}

// ---------------------------------------------------------------------------
// 2. Dual-Phase Page Contract & 301 Migration Auditor
// ---------------------------------------------------------------------------

export interface PageContractIssue {
  severity: 'error' | 'warning';
  code: string;
  route: string;
  message: string;
}

export interface PageContractRecord {
  route: string;
  file: string;
  locale: LocaleCode;
  lang: string;
  title: string;
  seoTitle: string;
  titleWidth: number;
  titleWithinBudget: boolean;
  description: string;
  canonical: string;
  canonicalValid: boolean;
  noindex: boolean;
  inSitemap: boolean;
  h1Count: number;
  h1Text: string;
  ssrBodyChars: number;
  ssrReadable: boolean;
  soft404Suspected: boolean;
  hreflangAlternates: Record<string, string>;
  hreflangSymmetric: boolean;
  jsonLdTypes: string[];
  jsonLdValid: boolean;
  ogComplete: boolean;
  ogImage: string;
  ogImageDims: { width: number; height: number } | null;
  status: 'Pass' | 'Fail' | 'Excluded';
  issues: PageContractIssue[];
}

export interface LlmsTxtLinkCheck {
  url: string;
  resolvedRoute: string | null;
  existsInDist: boolean;
  noindex: boolean;
  canonicalUrl: string | null;
  matchesCanonical: boolean;
  foreignOrigin: boolean;
  status:
    | 'Valid'
    | 'DeadLink'
    | 'NoindexLeak'
    | 'CanonicalMismatch'
    | 'ForeignOrigin'
    | 'InvalidUrl';
  detail: string;
}

export interface LlmsTxtReport {
  present: boolean;
  navigationHygieneNotice: string;
  totalLinks: number;
  validCount: number;
  deadLinkCount: number;
  noindexLinkCount: number;
  canonicalMismatchCount: number;
  foreignLinkCount: number;
  links: LlmsTxtLinkCheck[];
}

export interface PageContractReport {
  origin: string;
  distDir: string;
  titleBudget: number;
  checkedPages: number;
  indexablePages: number;
  noindexPages: number;
  passCount: number;
  failCount: number;
  sitemapUrls: number;
  robotsTxtPresent: boolean;
  robotsSitemapValid: boolean;
  llmsTxtPresent: boolean;
  llmsTxtReport: LlmsTxtReport;
  pages: PageContractRecord[];
  errors: PageContractIssue[];
  warnings: PageContractIssue[];
}

export type MigrationAction =
  | 'redirect_301'
  | 'redirect_308'
  | 'merge'
  | 'gone_410'
  | 'not_found_404'
  | 'keep';

export interface MigrationRule {
  old_url: string;
  new_url: string;
  action: MigrationAction;
  reason: string;
  canonical_target: string;
  owner: string;
  test_case: string;
  rollback_note: string;
}

export interface MigrationAuditRow extends MigrationRule {
  status: 'Pass' | 'Fail';
  hops: number;
  tested: boolean;
  issues: string[];
}

export interface MigrationAuditReport {
  totalOldUrls: number;
  testedActions: number;
  passedActions: number;
  failedActions: number;
  mappingCoverage: number;
  chains: string[][];
  cycles: string[][];
  canonicalConflicts: string[];
  homepageDumps: string[];
  rows: MigrationAuditRow[];
}

// ---------------------------------------------------------------------------
// 3. Append-Only Local GSC & GenAI Ledger
// ---------------------------------------------------------------------------

export type SearchIntentCategory =
  | 'definition'
  | 'howto'
  | 'troubleshoot'
  | 'compare'
  | 'data'
  | 'service'
  | 'navigational';

export type KeywordFlag =
  | 'sprint'
  | 'low-ctr'
  | 'new'
  | 'declining'
  | 'cannibalization';

export interface GscRow {
  date: string;
  page: string;
  query: string;
  country?: string;
  clicks: number;
  impressions: number;
  position: number;
  searchType?: 'web';
}

export interface GenAiAggregateRow {
  date: string;
  surface: 'ai-overviews' | 'ai-mode' | 'discover' | 'bing-ai-performance';
  locale: LocaleCode;
  clicks: number;
  impressions: number;
  ctr: number;
  positionAvailable: false;
  queryBreakdownAvailable: false;
  groundingQuerySample?: string;
  citationSharePct?: number;
  note: string;
}

export interface LedgerPageStat {
  page: string;
  impressions: number;
  clicks: number;
  position: number;
}

export interface LedgerWeeklyStat {
  week: string;
  impressions: number;
  clicks: number;
  position: number;
}

export interface LedgerKeywordRecord {
  id: string;
  query: string;
  normalized: string;
  core: string;
  intent: SearchIntentCategory;
  locale: LocaleCode;
  variants: string[];
  pages: LedgerPageStat[];
  weekly: LedgerWeeklyStat[];
  impressions: number;
  clicks: number;
  ctr: number;
  position: number;
  flags: KeywordFlag[];
}

export interface LedgerDocument {
  url: string;
  locale: LocaleCode;
  title: string;
  description: string;
  keywords: string[];
  links: string[];
  excerpts: string[];
  isStaticPage?: boolean;
  lastUpdated?: string;
  recentUseCount?: number;
  owner?: string;
}

export interface MatchCandidate {
  url: string;
  title: string;
  score: number;
  evidence: number;
  relevance: number;
  lexical: number;
  passage: string;
  titleHit: boolean;
  keywordHit: boolean;
}

export interface AnswerabilityGateResult {
  query: string;
  impressions: number;
  proposedAction:
    | 'UPDATE_EXISTING'
    | 'MERGE_EXISTING'
    | 'CREATE_NEW_PAGE'
    | 'RESEARCH_QUEUE'
    | 'RETIRE_OR_REJECT';
  q1_demandEvidence: { passed: boolean; detail: string };
  q2_existingCoverage: {
    passed: boolean;
    maxCoverage: number;
    nearestUrl: string | null;
    detail: string;
  };
  q3_ownershipAndExit: {
    passed: boolean;
    owner: string | null;
    reviewWindowDays: number | null;
    retirementRule: string | null;
    detail: string;
  };
  gatePassed: boolean;
  rejectionReason: string | null;
}

export interface KeywordMatchResult {
  keyword: string;
  core: string;
  intent: SearchIntentCategory;
  locale: LocaleCode;
  impressions: number;
  clicks: number;
  ctr: number;
  position: number;
  flags: KeywordFlag[];
  weekly: LedgerWeeklyStat[];
  pages: LedgerPageStat[];
  primary: MatchCandidate | null;
  cannibalRisk: boolean;
  alternates: MatchCandidate[];
  gap: boolean;
  linkOpportunities: string[];
  answerabilityGate: AnswerabilityGateResult;
}

export interface BucketBaseline {
  bucketLabel: string;
  minPos: number;
  maxPos: number;
  medianCtr: number;
  sampleCount: number;
}

export interface LedgerReport {
  builtAt: string;
  totalQueries: number;
  totalImpressions: number;
  totalClicks: number;
  bucketBaselines: BucketBaseline[];
  flagCounts: Record<KeywordFlag | 'gap' | 'linkOpp', number>;
  matches: KeywordMatchResult[];
  usefulPageRate: {
    usefulPages: number;
    totalPublishedPages: number;
    rate: number;
  };
  genAiSummary: {
    totalImpressions: number;
    totalClicks: number;
    rows: GenAiAggregateRow[];
    apiLimitsNotice: string;
  };
}

// ---------------------------------------------------------------------------
// 4. Frozen-Timeline SEO Experiment & Triage Engine
// ---------------------------------------------------------------------------

export type ExperimentVerdict =
  | 'Adopt'
  | 'Extend'
  | 'Rollback'
  | 'Refuted'
  | 'BlockedBySRM';

export interface ExperimentGuardrailSpec {
  metric: string;
  maxDegradationPct: number;
}

export interface ExperimentTimestamps {
  deployed_at: string;
  crawled_at: string;
  indexed_at: string;
  observed_at: string;
}

export interface ExperimentSpec {
  experimentId: string;
  title: string;
  hypothesis: string;
  unit: 'page' | 'cluster' | 'directory';
  splitKey: string;
  expectedAllocationRatio: number;
  primaryMetric: string;
  guardrails: ExperimentGuardrailSpec[];
  preCovariateMetric: string;
  minWindowDays: number;
  minPostIndexDays: number;
  minVersionConsistency: number;
  srmAlpha: number;
  stopRules: string;
  rollbackTrigger: string;
  owner: string;
  deadline: string;
  timestamps: ExperimentTimestamps;
  frozenProtocolHash?: string;
}

export interface ContaminationEvent {
  eventId: string;
  type:
    | 'hotspot_page'
    | 'site_migration'
    | 'concurrent_template_release'
    | 'cdn_split_leak'
    | 'algorithm_update_overlap'
    | 'bot_spike';
  occurredAt: string;
  affectedSharePct: number;
  description: string;
}

export interface ExperimentObservationRow {
  unitId: string;
  group: 'treatment' | 'control';
  preMetric: number;
  postMetric: number;
  guardrailValues: Record<string, number>;
  versionMatched: boolean;
  botFlagged: boolean;
  contaminatedEventId?: string;
}

export interface ExperimentDailyPoint {
  day: number;
  date: string;
  treatmentMean: number;
  controlMean: number;
  indexedSharePct: number;
  eventMarker?: string;
}

export interface ExperimentGuardrailResult {
  metric: string;
  treatmentMean: number;
  controlMean: number;
  deltaPct: number;
  maxDegradationPct: number;
  passed: boolean;
}

export interface ExperimentCheckResult {
  experimentId: string;
  title: string;
  hypothesis: string;
  unit: 'page' | 'cluster' | 'directory';
  splitKey: string;
  protocolHash: string;
  freezeVerified: boolean;
  timestamps: ExperimentTimestamps;
  srm: {
    treatmentCount: number;
    controlCount: number;
    totalCount: number;
    expectedRatio: number;
    observedRatio: number;
    chiSquare: number;
    pValue: number;
    alpha: number;
    passed: boolean;
  };
  versionCheck: {
    consistencyRate: number;
    minRequired: number;
    passed: boolean;
  };
  timelineCheck: {
    crawlLagDays: number;
    indexLagDays: number;
    postIndexDays: number;
    minPostIndexDays: number;
    readyForReadout: boolean;
    timelineNote: string;
  };
  contamination: {
    events: ContaminationEvent[];
    markedRowCount: number;
    botFlaggedCount: number;
    warning: string | null;
  };
  upliftBlocked: boolean;
  blockReasons: string[];
  rawMetrics: {
    treatmentMean: number;
    controlMean: number;
    rawUpliftPct: number;
  } | null;
  cupedMetrics: {
    theta: number;
    varianceReductionPct: number;
    adjustedTreatmentMean: number;
    adjustedControlMean: number;
    adjustedUpliftPct: number;
    ci95LowPct: number;
    ci95HighPct: number;
    pValue: number;
  } | null;
  guardrails: ExperimentGuardrailResult[];
  verdict: ExperimentVerdict;
  verdictReason: string;
  owner: string;
  deadline: string;
  dailySeries: ExperimentDailyPoint[];
}

export type TriageStepId =
  | 'deployments_config'
  | 'http_5xx_dns_cdn'
  | 'robots_canonical_sitemap'
  | 'crawl_and_index'
  | 'traffic_slices'
  | 'search_status_background';

export interface TriageStepInput {
  id: TriageStepId;
  status: 'checked_unchanged' | 'anomaly_found' | 'unchecked' | 'background_only';
  source: string;
  checkedAt: string;
  summary: string;
  findings?: string[];
}

export interface TriageStepResult {
  stepOrder: number;
  id: TriageStepId;
  label: string;
  status: 'checked_unchanged' | 'anomaly_found' | 'unchecked' | 'background_only';
  source: string;
  checkedAt: string;
  summary: string;
  findings: string[];
}

export interface IndexingQueueItem {
  url: string;
  contentVersionSha: string;
  state:
    | 'eligible'
    | 'queued'
    | 'sent'
    | 'acknowledged'
    | 'crawled'
    | 'indexed'
    | 'validated'
    | 'retry'
    | 'dead_letter'
    | 'blocked'
    | 'expired';
  errorClass: 'none' | 'transient' | 'request' | 'page_state' | 'unknown';
  attempts: number;
  lastAttemptAt: string;
  evidenceNote: string;
}

export interface IncidentTriagePacket {
  incidentId: string;
  title: string;
  detectedAt: string;
  affectedSampleCount: number;
  primaryHypothesis: string;
  negativeEvidenceCount: number;
  steps: TriageStepResult[];
  indexingQueueSummary: {
    total: number;
    retryRate: number;
    deadLetterRate: number;
    byErrorClass: Record<string, number>;
    items: IndexingQueueItem[];
  };
  nextAction: string;
  owner: string;
}

// ---------------------------------------------------------------------------
// 5. Site Audit Issues & Dashboard Bundle
// ---------------------------------------------------------------------------

export type SiteAuditIssueSeverity = 'error' | 'warning' | 'notice';

export interface SiteAuditIssueAffectedUrl {
  route: string;
  detail: string;
  isFixture?: boolean;
}

export interface SiteAuditIssueGroup {
  id: string;
  severity: SiteAuditIssueSeverity;
  code: string;
  titleEn: string;
  titleZh: string;
  descEn: string;
  descZh: string;
  affectedUrls: SiteAuditIssueAffectedUrl[];
  pctOfCrawled: number;
  fixSnippet: string;
  fixNoteEn: string;
  fixNoteZh: string;
}

export interface DemoDatasetBundle {
  seed: number;
  generatedAt: string;
  domain: string;
  robotsTxt?: string;
  botLogRows?: BotAccessLogRow[];
  geoReport: GeoEvaluationReport;
  botLogReport: BotLogAuditReport;
  ledgerReport: LedgerReport;
  contractReport: PageContractReport;
  migrationReport: MigrationAuditReport;
  siteAuditIssues?: SiteAuditIssueGroup[];
  realSnapshotMeta?: {
    realUrlCount: number;
    fixtureCount: number;
    telemetryNoteEn: string;
    telemetryNoteZh: string;
    sampleGscNoteEn: string;
    sampleGscNoteZh: string;
  };
  experiments: ExperimentCheckResult[];
  triagePacket: IncidentTriagePacket;
}
