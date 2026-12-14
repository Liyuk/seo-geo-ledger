import { sha256Hex } from '../shared/hash.ts';
import type {
  ClaimSupportState,
  CoverageState,
  EvidenceLifecycleState,
  GeoErrorType,
  GeoEvaluationReport,
  GeoObservationInput,
  GeoObservationRecord,
  GeoPromptConditionSummary,
  GeoRatioMetric,
  GeoRevisionQueueItem,
  GeoSourcePageRecord,
  PresenceState,
} from '../shared/types.ts';
import {
  auditRobotsPolicies,
  engineToSearchBot,
  evaluateRobotsForAgent,
  parseRobotsTxt,
  STANDARD_AI_AND_SEARCH_CRAWLERS,
} from './robots.ts';

function normalizeSpan(value: string): string {
  return value.replace(/\s+/gu, ' ').trim().toLowerCase();
}

function ratio(numerator: number, denominator: number, label: string): GeoRatioMetric {
  return {
    numerator,
    denominator,
    rate: denominator > 0 ? numerator / denominator : 0,
    label,
  };
}

export interface EvaluateGeoOptions {
  sourcePages?: Record<string, GeoSourcePageRecord>;
  robotsTxt?: string;
  minRepeats?: number;
  robotsAuditPaths?: string[];
}

function classifyCoverage(
  input: GeoObservationInput,
  robotsGroups: ReturnType<typeof parseRobotsTxt> | null,
): { coverageState: CoverageState; blockedReason: string | null } {
  if (input.http_status === 403 || input.http_status === 429) {
    return {
      coverageState: 'Blocked',
      blockedReason: input.blocked_reason ?? `HTTP ${input.http_status} WAF/rate-limit block`,
    };
  }
  if (input.http_status !== undefined && input.http_status >= 500) {
    return {
      coverageState: 'Unknown',
      blockedReason: input.blocked_reason ?? `HTTP ${input.http_status} origin unreachable`,
    };
  }
  if (input.blocked_reason && /timeout|unreachable|dns|unknown/iu.test(input.blocked_reason)) {
    return { coverageState: 'Unknown', blockedReason: input.blocked_reason };
  }
  if (input.blocked_reason) {
    return { coverageState: 'Blocked', blockedReason: input.blocked_reason };
  }
  if (robotsGroups) {
    const bot = engineToSearchBot(input.engine);
    const check = evaluateRobotsForAgent(robotsGroups, bot, input.target_url);
    if (!check.allowed) {
      return {
        coverageState: 'Excluded',
        blockedReason: `Excluded by robots.txt for ${bot} (${check.matchedRule})`,
      };
    }
  }
  return { coverageState: 'Checked', blockedReason: null };
}

function matchesTargetUrl(candidate: string, targetUrl: string): boolean {
  if (!candidate) return false;
  if (candidate === targetUrl) return true;
  const normTarget = targetUrl.endsWith('/') ? targetUrl : `${targetUrl}/`;
  try {
    const parsed = new URL(candidate);
    const normCandidate = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`;
    return normCandidate === normTarget || candidate.endsWith(targetUrl);
  } catch {
    const normCandidate = candidate.endsWith('/') ? candidate : `${candidate}/`;
    return normCandidate === normTarget;
  }
}

function verifySpanExists(page: GeoSourcePageRecord | undefined, sourceSpan: string | null | undefined): boolean {
  if (!page || !sourceSpan) return false;
  const target = normalizeSpan(sourceSpan);
  if (!target) return false;
  return page.passages.some((p) => normalizeSpan(p).includes(target));
}

export function evaluateGeoObservation(
  input: GeoObservationInput,
  sourcePages: Record<string, GeoSourcePageRecord> = {},
  robotsGroups: ReturnType<typeof parseRobotsTxt> | null = null,
): GeoObservationRecord {
  const { coverageState, blockedReason } = classifyCoverage(input, robotsGroups);
  const currentPage = sourcePages[input.target_url];
  const currentVersionSha = currentPage?.versionSha ?? null;
  const citationUrl = input.citation_url ? input.citation_url.trim() : null;
  const sourceSpan = input.source_span ? input.source_span.trim() : null;
  const fanOutQueries = [
    ...new Set(
      (input.fan_out_queries ?? input.fanOutQueries ?? [])
        .map((q) => q.trim())
        .filter(Boolean),
    ),
  ];
  const retrievedUrls = [
    ...new Set((input.retrieved_urls ?? []).map((u) => u.trim()).filter(Boolean)),
  ];
  const evidenceId =
    input.evidence_id ??
    `ev-${sha256Hex(`${input.prompt_id}|${input.engine}|${input.run_idx}|${input.page_version_sha}`).slice(0, 10)}`;

  const claimHash = sha256Hex(`${input.expected_claim}|${sourceSpan ?? ''}`);
  const retrievedMatch =
    Boolean(input.found_in_grounding) ||
    retrievedUrls.some((u) => matchesTargetUrl(u, input.target_url));
  const evidenceSnapshotSha256 = sha256Hex(
    `${input.answer_excerpt}|${citationUrl ?? ''}|${input.page_version_sha}|${blockedReason ?? ''}|${fanOutQueries.join(',')}|${String(retrievedMatch)}`,
  );

  // Audit Integrity Guard: Blocked, Excluded, or Unknown NEVER coerces into Pass, Retrieved, or ClaimSupported!
  if (coverageState !== 'Checked') {
    return {
      prompt_id: input.prompt_id,
      prompt_text: input.prompt_text,
      query_set_version: input.query_set_version,
      engine: input.engine,
      model_version: input.model_version,
      locale: input.locale,
      region: input.region,
      run_idx: input.run_idx,
      run_at: input.run_at,
      target_url: input.target_url,
      page_version_sha: input.page_version_sha,
      current_page_version_sha: currentVersionSha,
      coverageState,
      presence: 'NotMentioned',
      claimSupport: 'NotApplicable',
      ghostCitation: false,
      lifecycleState: coverageState === 'Unknown' ? 'Unknown' : 'Blocked',
      brandMentioned: false,
      citation_url: null,
      fanOutQueries,
      retrievedUrls: [],
      foundInGrounding: false,
      foundInUncited: false,
      evidence_id: evidenceId,
      expected_claim: input.expected_claim,
      source_span: null,
      answer_excerpt: input.answer_excerpt,
      claim_hash: claimHash,
      evidence_snapshot_sha256: evidenceSnapshotSha256,
      error_type: 'access_blocked',
      mode: input.mode ?? 'offline-replay',
      blocked_reason: blockedReason,
    };
  }

  const foundInUncited = !citationUrl && retrievedMatch;
  const foundInGrounding = retrievedMatch || Boolean(citationUrl);

  const presence: PresenceState = citationUrl
    ? 'Cited'
    : foundInUncited
      ? 'Retrieved'
      : input.brand_mentioned
        ? 'Mentioned'
        : 'NotMentioned';

  const versionMismatch =
    Boolean(currentVersionSha) && currentVersionSha !== input.page_version_sha;

  let claimSupport: ClaimSupportState;
  let errorType: GeoErrorType = input.error_type ?? 'none';

  if (presence === 'NotMentioned' || (presence === 'Retrieved' && !input.brand_mentioned)) {
    claimSupport = 'NotApplicable';
  } else if (versionMismatch) {
    claimSupport = 'Stale';
    errorType = errorType === 'none' ? 'freshness' : errorType;
  } else if (input.claim_verdict === 'Contradicted') {
    claimSupport = 'Contradicted';
    errorType = errorType === 'none' ? 'source' : errorType;
  } else if (presence === 'Cited' && input.claim_verdict === 'ClaimSupported') {
    if (currentPage && !verifySpanExists(currentPage, sourceSpan)) {
      // Integrity check: claimed source span must actually exist in pinned page version.
      claimSupport = 'Unverified';
      errorType = 'source';
    } else {
      claimSupport = 'ClaimSupported';
    }
  } else {
    claimSupport = 'Unverified';
    if (errorType === 'none') errorType = 'source';
  }

  const ghostCitation =
    presence === 'Cited' && (!input.brand_mentioned || claimSupport !== 'ClaimSupported');

  let lifecycleState: EvidenceLifecycleState;
  if (presence === 'NotMentioned') {
    lifecycleState = 'Unknown';
  } else if (claimSupport === 'ClaimSupported') {
    lifecycleState = 'ClaimSupported';
  } else if (claimSupport === 'Contradicted') {
    lifecycleState = 'Contradicted';
  } else if (claimSupport === 'Stale') {
    lifecycleState = 'Stale';
  } else if (ghostCitation) {
    lifecycleState = 'GhostCited';
  } else if (presence === 'Retrieved') {
    lifecycleState = 'Retrieved';
  } else if (presence === 'Cited') {
    lifecycleState = 'Unverified';
  } else {
    lifecycleState = 'Mentioned';
  }

  return {
    prompt_id: input.prompt_id,
    prompt_text: input.prompt_text,
    query_set_version: input.query_set_version,
    engine: input.engine,
    model_version: input.model_version,
    locale: input.locale,
    region: input.region,
    run_idx: input.run_idx,
    run_at: input.run_at,
    target_url: input.target_url,
    page_version_sha: input.page_version_sha,
    current_page_version_sha: currentVersionSha,
    coverageState,
    presence,
    claimSupport,
    ghostCitation,
    lifecycleState,
    brandMentioned: input.brand_mentioned,
    citation_url: citationUrl,
    fanOutQueries,
    retrievedUrls,
    foundInGrounding,
    foundInUncited,
    evidence_id: evidenceId,
    expected_claim: input.expected_claim,
    source_span: sourceSpan,
    answer_excerpt: input.answer_excerpt,
    claim_hash: claimHash,
    evidence_snapshot_sha256: evidenceSnapshotSha256,
    error_type: errorType,
    mode: input.mode ?? 'offline-replay',
    blocked_reason: null,
  };
}

export function evaluateGeoLedger(
  inputs: GeoObservationInput[],
  options: EvaluateGeoOptions = {},
): GeoEvaluationReport {
  const minRepeats = options.minRepeats ?? 3;
  const sourcePages = options.sourcePages ?? {};
  const robotsGroups = options.robotsTxt ? parseRobotsTxt(options.robotsTxt) : null;

  const observations = inputs.map((item) =>
    evaluateGeoObservation(item, sourcePages, robotsGroups),
  );

  const checkedObs = observations.filter((o) => o.coverageState === 'Checked');
  const blockedRuns = observations.filter((o) => o.coverageState === 'Blocked').length;
  const excludedRuns = observations.filter((o) => o.coverageState === 'Excluded').length;
  const unknownRuns = observations.filter((o) => o.coverageState === 'Unknown').length;

  const mentionRuns = checkedObs.filter((o) => o.brandMentioned).length;
  const foundInRuns = checkedObs.filter((o) => o.foundInUncited).length;
  const citedObs = checkedObs.filter((o) => o.presence === 'Cited');
  const supportedRuns = checkedObs.filter((o) => o.claimSupport === 'ClaimSupported').length;
  const ghostRuns = citedObs.filter((o) => o.ghostCitation).length;

  // Group by fixed condition (prompt_id + engine + model_version + locale)
  const conditionMap = new Map<string, GeoObservationRecord[]>();
  for (const obs of observations) {
    const key = `${obs.prompt_id}||${obs.engine}||${obs.model_version}||${obs.locale}`;
    const bucket = conditionMap.get(key) ?? [];
    bucket.push(obs);
    conditionMap.set(key, bucket);
  }

  const conditions: GeoPromptConditionSummary[] = [...conditionMap.values()].map((group) => {
    const sorted = [...group].sort((a, b) => a.run_idx - b.run_idx);
    const first = sorted[0]!;
    const cChecked = sorted.filter((o) => o.coverageState === 'Checked');
    const repeatN = sorted.length;
    const cMentions = cChecked.filter((o) => o.brandMentioned).length;
    const cFoundIn = cChecked.filter((o) => o.foundInUncited).length;
    const cCited = cChecked.filter((o) => o.presence === 'Cited').length;
    const cSupported = cChecked.filter((o) => o.claimSupport === 'ClaimSupported').length;
    const cContradicted = cChecked.filter((o) => o.claimSupport === 'Contradicted').length;
    const cStale = cChecked.filter((o) => o.claimSupport === 'Stale').length;
    const cUnverified = cChecked.filter((o) => o.claimSupport === 'Unverified').length;
    const cGhost = cChecked.filter((o) => o.ghostCitation).length;
    const cBlocked = sorted.filter((o) => o.coverageState !== 'Checked').length;
    const fanOutQueries = [...new Set(sorted.flatMap((o) => o.fanOutQueries))];

    const stabilityLabel =
      cBlocked === repeatN
        ? `Blocked ${cBlocked}/${repeatN}`
        : `Mention ${cMentions}/${cChecked.length} · Found-in ${cFoundIn}/${cChecked.length} · Cited ${cCited}/${cChecked.length} · Supported ${cSupported}/${cChecked.length}`;

    return {
      prompt_id: first.prompt_id,
      prompt_text: first.prompt_text,
      engine: first.engine,
      model_version: first.model_version,
      locale: first.locale,
      target_url: first.target_url,
      repeatN,
      insufficientRepeats: repeatN < minRepeats,
      checkedRuns: cChecked.length,
      blockedRuns: cBlocked,
      mentionRuns: cMentions,
      foundInRuns: cFoundIn,
      citedRuns: cCited,
      supportedRuns: cSupported,
      contradictedRuns: cContradicted,
      staleRuns: cStale,
      unverifiedRuns: cUnverified,
      ghostRuns: cGhost,
      fanOutQueries,
      stabilityLabel,
      observations: sorted,
    };
  });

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

  const auditPaths = options.robotsAuditPaths?.length
    ? options.robotsAuditPaths
    : ['/', ...new Set(observations.map((o) => o.target_url))];

  const crawlerAudit = options.robotsTxt
    ? auditPaths.flatMap((p) =>
        auditRobotsPolicies(options.robotsTxt!, p, STANDARD_AI_AND_SEARCH_CRAWLERS),
      )
    : [];

  return {
    compositeScoreDisabled: true,
    policyStatement:
      'No composite 0-100 score. Mention, Found-in (retrieved without citation), Citation, Claim Support, Ghost Citation, and Blocked/Unknown coverage are reported with explicit numerators and denominators.',
    overallCoverageVerdict:
      blockedRuns + excludedRuns + unknownRuns > 0 ? 'INCOMPLETE_OR_BLOCKED' : 'COMPLETE',
    totalRuns: observations.length,
    checkedRuns: checkedObs.length,
    blockedRuns,
    excludedRuns,
    unknownRuns,
    minRepeatsEnforced: minRepeats,
    insufficientRepeatConditions: conditions.filter((c) => c.insufficientRepeats).length,
    metrics: {
      mentionRate: ratio(mentionRuns, checkedObs.length, 'Mention Rate (Brand Mentioned / Checked)'),
      foundInRate: ratio(
        foundInRuns,
        checkedObs.length,
        'Found-in Rate (Retrieved without citation / Checked)',
      ),
      citationRate: ratio(citedObs.length, checkedObs.length, 'Citation Rate (Cited / Checked)'),
      claimSupportRate: ratio(
        supportedRuns,
        checkedObs.length,
        'Claim Support Rate (Supported / Checked)',
      ),
      citedSupportRate: ratio(
        supportedRuns,
        citedObs.length,
        'Cited Claim Support Rate (Supported / Cited)',
      ),
      ghostCitationRate: ratio(
        ghostRuns,
        citedObs.length,
        'Ghost Citation Rate (Links without brand or claim support / Cited)',
      ),
    },
    conditions,
    observations,
    revisionQueue,
    crawlerAudit,
  };
}
