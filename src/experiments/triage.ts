import type {
  IncidentTriagePacket,
  IndexingQueueItem,
  TriageStepId,
  TriageStepInput,
  TriageStepResult,
} from '../shared/types.ts';

const STRICT_CAUSATION_ORDER: readonly { id: TriageStepId; label: string }[] = [
  { id: 'deployments_config', label: '1. Deployments & Config Changes' },
  { id: 'http_5xx_dns_cdn', label: '2. HTTP 5xx, DNS, CDN & WAF' },
  { id: 'robots_canonical_sitemap', label: '3. Robots, Noindex, Canonical & Sitemap' },
  { id: 'crawl_and_index', label: '4. Search Crawl & Index Coverage' },
  { id: 'traffic_slices', label: '5. Template / Locale / Query / Device Slices' },
  { id: 'search_status_background', label: '6. Public Search Status & Core Updates (Background Only)' },
];

export interface TriagePacketInput {
  incidentId: string;
  title: string;
  detectedAt: string;
  affectedSampleCount: number;
  owner: string;
  steps: Partial<Record<TriageStepId, Omit<TriageStepInput, 'id'>>>;
  indexingQueue?: IndexingQueueItem[];
}

export function buildIncidentTriagePacket(input: TriagePacketInput): IncidentTriagePacket {
  const steps: TriageStepResult[] = STRICT_CAUSATION_ORDER.map((meta, idx) => {
    const provided = input.steps[meta.id];
    const isBackground = meta.id === 'search_status_background';
    if (!provided) {
      return {
        stepOrder: idx + 1,
        id: meta.id,
        label: meta.label,
        status: isBackground ? 'background_only' : 'unchecked',
        source: 'not-inspected',
        checkedAt: input.detectedAt,
        summary: isBackground
          ? 'Search Status overlaid only as background context after steps 1-5.'
          : 'Not inspected yet — complete prior causation layer before blaming external updates.',
        findings: [],
      };
    }

    // Strict boundary: search_status_background can never become the primary anomaly if steps 1-5 are unchecked.
    const status =
      isBackground && provided.status === 'anomaly_found'
        ? 'background_only'
        : provided.status;

    return {
      stepOrder: idx + 1,
      id: meta.id,
      label: meta.label,
      status,
      source: provided.source,
      checkedAt: provided.checkedAt,
      summary: provided.summary,
      findings: provided.findings ?? [],
    };
  });

  const negativeEvidenceCount = steps.filter(
    (s) => s.status === 'checked_unchanged',
  ).length;
  const firstAnomaly = steps.find((s) => s.status === 'anomaly_found');
  const uncheckedPredecessors = steps.filter(
    (s) => s.stepOrder <= 5 && s.status === 'unchecked',
  );

  let primaryHypothesis: string;
  let nextAction: string;
  if (firstAnomaly) {
    primaryHypothesis = `Layer ${firstAnomaly.stepOrder} (${firstAnomaly.label}): ${firstAnomaly.summary}`;
    nextAction = `Fix single primary variable in ${firstAnomaly.id}, verify live response, then re-queue affected canonical URLs cleanly.`;
  } else if (uncheckedPredecessors.length > 0) {
    primaryHypothesis = `Incomplete triage: layers ${uncheckedPredecessors.map((s) => s.stepOrder).join(', ')} remain unchecked; refusing external algorithm attribution.`;
    nextAction = `Inspect ${uncheckedPredecessors[0]!.label} and record either anomaly or checked_unchanged negative evidence.`;
  } else {
    primaryHypothesis =
      'All internal layers 1-5 verified unchanged (negative evidence preserved); evaluate demand shifts and Search Status background.';
    nextAction = 'Monitor query/market slices across 14-day window before changing templates.';
  }

  const queueItems = input.indexingQueue ?? [];
  const sentStates = new Set([
    'sent',
    'acknowledged',
    'crawled',
    'indexed',
    'validated',
    'retry',
    'dead_letter',
    'blocked',
    'expired',
  ]);
  const sentCount = queueItems.filter((q) => sentStates.has(q.state)).length;
  const retryCount = queueItems.filter((q) => q.state === 'retry').length;
  const deadLetterCount = queueItems.filter((q) => q.state === 'dead_letter').length;

  const byErrorClass: Record<string, number> = {
    transient: 0,
    request: 0,
    page_state: 0,
    unknown: 0,
  };
  for (const item of queueItems) {
    if (item.errorClass !== 'none') {
      byErrorClass[item.errorClass] = (byErrorClass[item.errorClass] ?? 0) + 1;
    }
  }

  return {
    incidentId: input.incidentId,
    title: input.title,
    detectedAt: input.detectedAt,
    affectedSampleCount: input.affectedSampleCount,
    primaryHypothesis,
    negativeEvidenceCount,
    steps,
    indexingQueueSummary: {
      total: queueItems.length,
      retryRate: sentCount > 0 ? retryCount / sentCount : 0,
      deadLetterRate: sentCount > 0 ? deadLetterCount / sentCount : 0,
      byErrorClass,
      items: queueItems,
    },
    nextAction,
    owner: input.owner,
  };
}
