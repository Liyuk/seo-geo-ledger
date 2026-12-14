import { canonicalSha256 } from '../shared/hash.ts';
import type {
  ContaminationEvent,
  ExperimentCheckResult,
  ExperimentDailyPoint,
  ExperimentGuardrailResult,
  ExperimentObservationRow,
  ExperimentSpec,
  ExperimentVerdict,
} from '../shared/types.ts';

/** Complementary error function erfc(x) using high-precision Abramowitz & Stegun 7.1.26. */
export function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * z);
  const poly =
    t *
    (0.254829592 +
      t *
        (-0.284496736 +
          t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const r = poly * Math.exp(-z * z);
  return x >= 0 ? r : 2 - r;
}

export function twoSidedNormalPValue(zScore: number): number {
  return Math.max(0, Math.min(1, erfc(Math.abs(zScore) / Math.SQRT2)));
}

export function freezeExperimentSpec(spec: ExperimentSpec): string {
  const { frozenProtocolHash: _ignored, ...canonicalSpec } = spec;
  void _ignored;
  return canonicalSha256(canonicalSpec);
}

export function chiSquareSrmTest(
  treatmentCount: number,
  controlCount: number,
  expectedRatio = 0.5,
  alpha = 0.001,
): {
  treatmentCount: number;
  controlCount: number;
  totalCount: number;
  expectedRatio: number;
  observedRatio: number;
  chiSquare: number;
  pValue: number;
  alpha: number;
  passed: boolean;
} {
  const totalCount = treatmentCount + controlCount;
  if (totalCount === 0) {
    return {
      treatmentCount,
      controlCount,
      totalCount: 0,
      expectedRatio,
      observedRatio: 0,
      chiSquare: 0,
      pValue: 1,
      alpha,
      passed: false,
    };
  }
  const expT = totalCount * expectedRatio;
  const expC = totalCount * (1 - expectedRatio);
  const chiSquare =
    ((treatmentCount - expT) ** 2) / expT + ((controlCount - expC) ** 2) / expC;
  // For 1 degree of freedom, P(Chi2 >= x) = erfc(sqrt(x / 2))
  const pValue = Math.max(0, Math.min(1, erfc(Math.sqrt(chiSquare / 2))));
  return {
    treatmentCount,
    controlCount,
    totalCount,
    expectedRatio,
    observedRatio: treatmentCount / totalCount,
    chiSquare,
    pValue,
    alpha,
    passed: pValue >= alpha,
  };
}

function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function variance(values: number[], avg?: number): number {
  if (values.length < 2) return 0;
  const m = avg ?? mean(values);
  return values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1);
}

function covariance(xs: number[], ys: number[], mx?: number, my?: number): number {
  if (xs.length < 2 || xs.length !== ys.length) return 0;
  const avgX = mx ?? mean(xs);
  const avgY = my ?? mean(ys);
  let total = 0;
  for (let i = 0; i < xs.length; i += 1) {
    total += (xs[i]! - avgX) * (ys[i]! - avgY);
  }
  return total / (xs.length - 1);
}

export interface EvaluateExperimentInput {
  spec: ExperimentSpec;
  observations: ExperimentObservationRow[];
  contaminationEvents?: ContaminationEvent[];
  dailySeries?: ExperimentDailyPoint[];
}

export function evaluateExperimentProtocol(
  input: EvaluateExperimentInput,
): ExperimentCheckResult {
  const { spec, observations, contaminationEvents = [], dailySeries = [] } = input;
  const computedHash = freezeExperimentSpec(spec);
  const freezeVerified = spec.frozenProtocolHash
    ? spec.frozenProtocolHash === computedHash
    : true;

  const treatmentRows = observations.filter((r) => r.group === 'treatment');
  const controlRows = observations.filter((r) => r.group === 'control');

  const srm = chiSquareSrmTest(
    treatmentRows.length,
    controlRows.length,
    spec.expectedAllocationRatio,
    spec.srmAlpha,
  );

  const matchedCount = observations.filter((r) => r.versionMatched).length;
  const consistencyRate = observations.length > 0 ? matchedCount / observations.length : 0;
  const versionCheck = {
    consistencyRate,
    minRequired: spec.minVersionConsistency,
    passed: consistencyRate >= spec.minVersionConsistency,
  };

  const deployedMs = Date.parse(spec.timestamps.deployed_at);
  const crawledMs = Date.parse(spec.timestamps.crawled_at);
  const indexedMs = Date.parse(spec.timestamps.indexed_at);
  const observedMs = Date.parse(spec.timestamps.observed_at);

  const crawlLagDays = Math.max(0, (crawledMs - deployedMs) / 86_400_000);
  const indexLagDays = Math.max(0, (indexedMs - crawledMs) / 86_400_000);
  const postIndexDays = Math.max(0, (observedMs - indexedMs) / 86_400_000);
  const readyForReadout = postIndexDays >= spec.minPostIndexDays;

  const timelineNote = readyForReadout
    ? `Crawl lag ${crawlLagDays.toFixed(1)}d, index lag ${indexLagDays.toFixed(1)}d, post-index window ${postIndexDays.toFixed(1)}d >= ${spec.minPostIndexDays}d minimum.`
    : `Post-index window is only ${postIndexDays.toFixed(1)}d (< ${spec.minPostIndexDays}d minimum after indexed_at); crawl/index lag prevents final attribution.`;

  const markedRowCount = observations.filter((r) => Boolean(r.contaminatedEventId)).length;
  const botFlaggedCount = observations.filter((r) => r.botFlagged).length;
  const hasContamination = contaminationEvents.length > 0 || markedRowCount > 0 || botFlaggedCount > 0;
  const contaminationWarning = hasContamination
    ? `Detected ${contaminationEvents.length} contamination event(s), ${markedRowCount} marked unit(s), and ${botFlaggedCount} bot-flagged row(s). Rows remain marked (never silently deleted); CUPED cannot clean split/window contamination.`
    : null;

  const blockReasons: string[] = [];
  if (!freezeVerified) {
    blockReasons.push(
      `Frozen protocol hash mismatch (${computedHash.slice(0, 12)} !== ${spec.frozenProtocolHash?.slice(0, 12)}): possible post-hoc metric or window change.`,
    );
  }
  if (!srm.passed) {
    blockReasons.push(
      `Sample Ratio Mismatch failed: observed ${(srm.observedRatio * 100).toFixed(2)}% vs expected ${(srm.expectedRatio * 100).toFixed(2)}% (chi2=${srm.chiSquare.toFixed(2)}, p=${srm.pValue.toExponential(2)} < ${srm.alpha}). Uplift & CUPED are physically blocked.`,
    );
  }
  if (!versionCheck.passed) {
    blockReasons.push(
      `Version consistency ${(consistencyRate * 100).toFixed(1)}% is below ${(spec.minVersionConsistency * 100).toFixed(1)}% minimum (stale CDN or incomplete rollout).`,
    );
  }

  const upliftBlocked = !freezeVerified || !srm.passed || !versionCheck.passed;

  // Guardrails still evaluated transparently so worsening UX/errors cannot hide behind SRM.
  const guardrails: ExperimentGuardrailResult[] = spec.guardrails.map((g) => {
    const tVals = treatmentRows.map((r) => r.guardrailValues[g.metric] ?? 0);
    const cVals = controlRows.map((r) => r.guardrailValues[g.metric] ?? 0);
    const tMean = mean(tVals);
    const cMean = mean(cVals);
    const deltaPct = cMean !== 0 ? ((tMean - cMean) / Math.abs(cMean)) * 100 : 0;
    const passed = deltaPct <= g.maxDegradationPct;
    return {
      metric: g.metric,
      treatmentMean: tMean,
      controlMean: cMean,
      deltaPct,
      maxDegradationPct: g.maxDegradationPct,
      passed,
    };
  });

  if (upliftBlocked) {
    return {
      experimentId: spec.experimentId,
      title: spec.title,
      hypothesis: spec.hypothesis,
      unit: spec.unit,
      splitKey: spec.splitKey,
      protocolHash: computedHash,
      freezeVerified,
      timestamps: spec.timestamps,
      srm,
      versionCheck,
      timelineCheck: {
        crawlLagDays,
        indexLagDays,
        postIndexDays,
        minPostIndexDays: spec.minPostIndexDays,
        readyForReadout,
        timelineNote,
      },
      contamination: {
        events: contaminationEvents,
        markedRowCount,
        botFlaggedCount,
        warning: contaminationWarning,
      },
      upliftBlocked: true,
      blockReasons,
      rawMetrics: null,
      cupedMetrics: null,
      guardrails,
      verdict: !srm.passed ? 'BlockedBySRM' : 'Rollback',
      verdictReason: blockReasons.join(' '),
      owner: spec.owner,
      deadline: spec.deadline,
      dailySeries,
    };
  }

  // Clean split & version verified -> compute raw and CUPED metrics
  const tPost = treatmentRows.map((r) => r.postMetric);
  const cPost = controlRows.map((r) => r.postMetric);
  const rawTMean = mean(tPost);
  const rawCMean = mean(cPost);
  const rawUpliftPct = rawCMean !== 0 ? ((rawTMean - rawCMean) / rawCMean) * 100 : 0;

  const allPre = observations.map((r) => r.preMetric);
  const allPost = observations.map((r) => r.postMetric);
  const preGlobalMean = mean(allPre);
  const preVar = variance(allPre, preGlobalMean);
  const theta = preVar > 0 ? covariance(allPre, allPost, preGlobalMean) / preVar : 0;

  const tCuped = treatmentRows.map((r) => r.postMetric - theta * (r.preMetric - preGlobalMean));
  const cCuped = controlRows.map((r) => r.postMetric - theta * (r.preMetric - preGlobalMean));

  const adjTMean = mean(tCuped);
  const adjCMean = mean(cCuped);
  const rawVarSum = variance(tPost, rawTMean) + variance(cPost, rawCMean);
  const cupedVarSum = variance(tCuped, adjTMean) + variance(cCuped, adjCMean);
  const varianceReductionPct =
    rawVarSum > 0 ? Math.max(0, ((rawVarSum - cupedVarSum) / rawVarSum) * 100) : 0;

  const se = Math.sqrt(
    (treatmentRows.length > 0 ? variance(tCuped, adjTMean) / treatmentRows.length : 0) +
      (controlRows.length > 0 ? variance(cCuped, adjCMean) / controlRows.length : 0),
  );
  const diff = adjTMean - adjCMean;
  const zScore = se > 0 ? diff / se : 0;
  const pValue = twoSidedNormalPValue(zScore);
  const baseDenom = adjCMean !== 0 ? adjCMean : 1;
  const adjustedUpliftPct = (diff / baseDenom) * 100;
  const ci95LowPct = ((diff - 1.96 * se) / baseDenom) * 100;
  const ci95HighPct = ((diff + 1.96 * se) / baseDenom) * 100;

  const anyGuardrailFailed = guardrails.some((g) => !g.passed);
  const severeContamination = contaminationEvents.some((e) => e.affectedSharePct >= 5);

  let verdict: ExperimentVerdict;
  let verdictReason: string;
  if (anyGuardrailFailed) {
    verdict = 'Rollback';
    verdictReason = 'Guardrail metric exceeded maximum allowed degradation.';
  } else if (!readyForReadout || severeContamination) {
    verdict = 'Extend';
    verdictReason = !readyForReadout
      ? timelineNote
      : 'Contamination event overlaps >= 5% of sample; extend observation or isolate window before adoption.';
  } else if (pValue < 0.05 && adjustedUpliftPct > 0) {
    verdict = 'Adopt';
    verdictReason = `SRM passed (p=${srm.pValue.toFixed(3)}), version consistency ${(consistencyRate * 100).toFixed(1)}%, post-index window ${postIndexDays.toFixed(1)}d complete, and CUPED adjusted uplift is +${adjustedUpliftPct.toFixed(2)}% (p=${pValue.toExponential(2)}).`;
  } else if (pValue < 0.05 && adjustedUpliftPct < 0) {
    verdict = 'Refuted';
    verdictReason = `Statistically negative primary outcome (${adjustedUpliftPct.toFixed(2)}%, p=${pValue.toExponential(2)}); hypothesis refuted.`;
  } else {
    verdict = 'Extend';
    verdictReason = `Inconclusive CUPED effect (${adjustedUpliftPct.toFixed(2)}%, p=${pValue.toFixed(3)}); extend observation window within frozen deadline.`;
  }

  return {
    experimentId: spec.experimentId,
    title: spec.title,
    hypothesis: spec.hypothesis,
    unit: spec.unit,
    splitKey: spec.splitKey,
    protocolHash: computedHash,
    freezeVerified,
    timestamps: spec.timestamps,
    srm,
    versionCheck,
    timelineCheck: {
      crawlLagDays,
      indexLagDays,
      postIndexDays,
      minPostIndexDays: spec.minPostIndexDays,
      readyForReadout,
      timelineNote,
    },
    contamination: {
      events: contaminationEvents,
      markedRowCount,
      botFlaggedCount,
      warning: contaminationWarning,
    },
    upliftBlocked: false,
    blockReasons: [],
    rawMetrics: {
      treatmentMean: rawTMean,
      controlMean: rawCMean,
      rawUpliftPct,
    },
    cupedMetrics: {
      theta,
      varianceReductionPct,
      adjustedTreatmentMean: adjTMean,
      adjustedControlMean: adjCMean,
      adjustedUpliftPct,
      ci95LowPct,
      ci95HighPct,
      pValue,
    },
    guardrails,
    verdict,
    verdictReason,
    owner: spec.owner,
    deadline: spec.deadline,
    dailySeries,
  };
}
