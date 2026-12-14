import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildIncidentTriagePacket,
  chiSquareSrmTest,
  evaluateExperimentProtocol,
  freezeExperimentSpec,
} from '../src/experiments/index.ts';
import type { ExperimentObservationRow, ExperimentSpec } from '../src/shared/types.ts';

function baseSpec(overrides: Partial<ExperimentSpec> = {}): ExperimentSpec {
  const spec: ExperimentSpec = {
    experimentId: 'EXP-TEST-1',
    title: 'Test Experiment',
    hypothesis: 'Structured steps improve completions',
    unit: 'page',
    splitKey: 'url_hash',
    expectedAllocationRatio: 0.5,
    primaryMetric: 'completions',
    guardrails: [{ metric: 'lcp_ms', maxDegradationPct: 5 }],
    preCovariateMetric: 'pre_completions',
    minWindowDays: 21,
    minPostIndexDays: 14,
    minVersionConsistency: 0.95,
    srmAlpha: 0.001,
    stopRules: 'Stop on SRM or LCP > 5%',
    rollbackTrigger: 'SRM < 0.001',
    owner: 'owner-a',
    deadline: '2026-12-30',
    timestamps: {
      deployed_at: '2026-11-01T00:00:00Z',
      crawled_at: '2026-11-03T00:00:00Z',
      indexed_at: '2026-11-06T00:00:00Z',
      observed_at: '2026-11-28T00:00:00Z',
    },
    ...overrides,
  };
  return { ...spec, frozenProtocolHash: freezeExperimentSpec(spec) };
}

test('chiSquareSrmTest catches imbalanced split and blocks uplift/CUPED', () => {
  const srmFail = chiSquareSrmTest(600, 400, 0.5, 0.001);
  assert.equal(srmFail.passed, false);
  assert.ok(srmFail.chiSquare > 39);
  assert.ok(srmFail.pValue < 1e-8);

  const spec = baseSpec();
  const obs: ExperimentObservationRow[] = Array.from({ length: 1000 }, (_, i) => ({
    unitId: `u-${i}`,
    group: i < 600 ? 'treatment' : 'control',
    preMetric: 10,
    postMetric: i < 600 ? 15 : 10,
    guardrailValues: { lcp_ms: 1500 },
    versionMatched: true,
    botFlagged: false,
  }));

  const res = evaluateExperimentProtocol({ spec, observations: obs });
  assert.equal(res.srm.passed, false);
  assert.equal(res.upliftBlocked, true);
  assert.equal(res.cupedMetrics, null);
  assert.equal(res.verdict, 'BlockedBySRM');
});

test('Frozen hash tamper check catches post-hoc window modification', () => {
  const spec = baseSpec();
  const tampered: ExperimentSpec = {
    ...spec,
    minPostIndexDays: 2, // changed after freeze!
  };
  const obs: ExperimentObservationRow[] = Array.from({ length: 200 }, (_, i) => ({
    unitId: `u-${i}`,
    group: i % 2 === 0 ? 'treatment' : 'control',
    preMetric: 10,
    postMetric: 12,
    guardrailValues: { lcp_ms: 1500 },
    versionMatched: true,
    botFlagged: false,
  }));

  const res = evaluateExperimentProtocol({ spec: tampered, observations: obs });
  assert.equal(res.freezeVerified, false);
  assert.equal(res.upliftBlocked, true);
});

test('Clean frozen experiment reduces variance with CUPED and returns Adopt', () => {
  const spec = baseSpec();
  const obs: ExperimentObservationRow[] = Array.from({ length: 400 }, (_, i) => {
    const pre = 10 + (i % 25);
    const group: 'treatment' | 'control' = i % 2 === 0 ? 'treatment' : 'control';
    return {
      unitId: `u-${i}`,
      group,
      preMetric: pre,
      postMetric: group === 'treatment' ? pre * 1.15 + 1 : pre * 1.0 + 1,
      guardrailValues: { lcp_ms: 1500 },
      versionMatched: true,
      botFlagged: false,
    };
  });

  const res = evaluateExperimentProtocol({ spec, observations: obs });
  assert.equal(res.srm.passed, true);
  assert.equal(res.upliftBlocked, false);
  assert.ok(res.cupedMetrics);
  assert.ok(res.cupedMetrics.varianceReductionPct > 50);
  assert.ok(res.cupedMetrics.adjustedUpliftPct > 10);
  assert.equal(res.verdict, 'Adopt');
});

test('Incident triage preserves negative evidence and prevents skipping directly to Search Status', () => {
  const incomplete = buildIncidentTriagePacket({
    incidentId: 'INC-1',
    title: 'Drop check',
    detectedAt: '2026-12-10T00:00:00Z',
    affectedSampleCount: 10,
    owner: 'sre',
    steps: {
      search_status_background: {
        status: 'anomaly_found', // should be clamped to background_only!
        source: 'Search Status',
        checkedAt: '2026-12-10T01:00:00Z',
        summary: 'Core update started',
      },
    },
    indexingQueue: [
      {
        url: 'https://example.com/a',
        contentVersionSha: 'v1',
        state: 'acknowledged',
        errorClass: 'unknown',
        attempts: 1,
        lastAttemptAt: '2026-12-10T00:00:00Z',
        evidenceNote: '202 received',
      },
      {
        url: 'https://example.com/b',
        contentVersionSha: 'v1',
        state: 'retry',
        errorClass: 'transient',
        attempts: 2,
        lastAttemptAt: '2026-12-10T00:00:00Z',
        evidenceNote: '429 backoff',
      },
    ],
  });

  assert.equal(incomplete.steps[5]?.status, 'background_only');
  assert.match(incomplete.primaryHypothesis, /Incomplete triage/);
  assert.equal(incomplete.indexingQueueSummary.retryRate, 0.5);
});
