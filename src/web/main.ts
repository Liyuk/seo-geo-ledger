import {
  applyBotLogsToBundle,
  applyGscCsvToBundle,
  applyLlmsTxtToBundle,
  applyRobotsTxtToBundle,
  createSampleGscCsv,
  detectLocalImportKind,
  type LocalImportSummary,
} from '../shared/browser-import.ts';
import type {
  BotAccessLogRow,
  DemoDatasetBundle,
  GeoObservationRecord,
  KeywordMatchResult,
  PageContractRecord,
} from '../shared/types.ts';
import {
  renderCtrBaselineChart,
  renderExperimentTimelineChart,
  renderGeoEngineChart,
  renderSparkline,
} from './charts.ts';
import {
  getDict,
  translateState,
  translateTriageLayer,
  type UiLang,
} from './i18n.ts';

type TabId = 'geo' | 'ledger' | 'contract' | 'experiments';

interface AppState {
  tab: TabId;
  lang: UiLang;
  theme: 'light' | 'dark';
  geoEngine: string;
  geoState: string;
  geoQuery: string;
  selectedEvidenceId: string | null;
  ledgerFlag: string;
  ledgerLocale: string;
  ledgerSearch: string;
  selectedKeyword: string | null;
  contractLocale: string;
  contractStatus: string;
  selectedRoute: string | null;
  selectedExpIdx: number;
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
}

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function stateBadgeClass(state: string): string {
  if (
    [
      'Pass',
      'ClaimSupported',
      'Adopt',
      'Checked',
      'checked_unchanged',
      'validated',
      'indexed',
      'Aligned',
      'Valid',
    ].includes(state)
  ) {
    return 'b-pass';
  }
  if (state === 'Retrieved') {
    return 'b-retrieved';
  }
  if (
    [
      'Contradicted',
      'Fail',
      'Rollback',
      'BlockedBySRM',
      'Refuted',
      'anomaly_found',
      'dead_letter',
      'blocked',
      'DisallowedServed200',
      'AllowedWafBlocked',
      'MixedMismatch',
      'DISALLOWED_BOT_SERVED_200',
      'ALLOWED_BOT_WAF_BLOCKED',
      'DeadLink',
      'NoindexLeak',
      'CanonicalMismatch',
    ].includes(state)
  ) {
    return 'b-fail';
  }
  if (
    [
      'Stale',
      'GhostCited',
      'Extend',
      'sprint',
      'low-ctr',
      'declining',
      'cannibalization',
      'retry',
      'OriginError',
      'ALLOWED_BOT_ORIGIN_ERROR',
      'ForeignOrigin',
      'InvalidUrl',
    ].includes(state)
  ) {
    return 'b-warn';
  }
  if (
    [
      'Blocked',
      'Excluded',
      'Unknown',
      'NotMentioned',
      'NotApplicable',
      'unchecked',
      'background_only',
      'NoTraffic',
    ].includes(state)
  ) {
    return 'b-blocked';
  }
  return 'b-info';
}

function loadEmbeddedData(): DemoDatasetBundle {
  const el = document.getElementById('sgl-demo-data');
  if (!el?.textContent) throw new Error('Embedded demo dataset missing.');
  return JSON.parse(el.textContent) as DemoDatasetBundle;
}

function initialTab(): TabId {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('tab');
  if (raw === 'geo' || raw === 'ledger' || raw === 'contract' || raw === 'experiments') {
    return raw;
  }
  return 'geo';
}

function initialLang(): UiLang {
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get('lang') ?? '').toLowerCase();
  if (raw === 'zh' || raw === 'zh-cn') return 'zh';
  return 'en';
}

function syncUrl(tab: TabId, lang: UiLang): void {
  const url = new URL(window.location.href);
  url.searchParams.set('tab', tab);
  url.searchParams.set('lang', lang);
  window.history.replaceState({}, '', url.toString());
}

function renderGeoTab(data: DemoDatasetBundle, state: AppState): string {
  const lang = state.lang;
  const dict = getDict(lang);
  const t = dict.geo;
  const geo = data.geoReport;
  const botLogs = data.botLogReport;
  const engines = [...new Set(geo.observations.map((o) => o.engine))];

  const filteredObs = geo.observations.filter((o) => {
    if (state.geoEngine !== 'all' && o.engine !== state.geoEngine) return false;
    if (state.geoState !== 'all') {
      if (state.geoState === 'Blocked') {
        if (o.coverageState === 'Checked') return false;
      } else if (o.lifecycleState !== state.geoState) {
        return false;
      }
    }
    if (state.geoQuery.trim()) {
      const q = state.geoQuery.toLowerCase();
      const fanOutMatch = o.fanOutQueries.some((fq) => fq.toLowerCase().includes(q));
      if (
        !o.prompt_text.toLowerCase().includes(q) &&
        !o.target_url.toLowerCase().includes(q) &&
        !o.prompt_id.toLowerCase().includes(q) &&
        !fanOutMatch
      ) {
        return false;
      }
    }
    return true;
  });

  const selectedObs: GeoObservationRecord =
    geo.observations.find((o) => o.evidence_id === state.selectedEvidenceId) ??
    filteredObs[0] ??
    geo.observations[0]!;

  const condMap = new Map<string, GeoObservationRecord[]>();
  for (const obs of filteredObs) {
    const key = `${obs.prompt_id}||${obs.engine}`;
    const list = condMap.get(key) ?? [];
    list.push(obs);
    condMap.set(key, list);
  }

  return `
    <div class="kpi-grid kpi-grid-5">
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiMention)}</div>
        <div class="kpi-value">${pct(geo.metrics.mentionRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiMentionSub(geo.metrics.mentionRate.numerator, geo.metrics.mentionRate.denominator))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiFoundIn)}</div>
        <div class="kpi-value" style="color:var(--retrieved)">${pct(geo.metrics.foundInRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiFoundInSub(geo.metrics.foundInRate.numerator, geo.metrics.foundInRate.denominator))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiCitation)}</div>
        <div class="kpi-value">${pct(geo.metrics.citationRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiCitationSub(geo.metrics.citationRate.numerator, geo.metrics.citationRate.denominator))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiClaimSupport)}</div>
        <div class="kpi-value">${pct(geo.metrics.claimSupportRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiClaimSupportSub(geo.metrics.claimSupportRate.numerator, geo.metrics.claimSupportRate.denominator, pct(geo.metrics.citedSupportRate.rate)))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiGhostGuard)}</div>
        <div class="kpi-value">${geo.metrics.ghostCitationRate.numerator}/${geo.metrics.ghostCitationRate.denominator} <span style="font-size:13px;color:var(--ink-muted)">${esc(t.ghostUnit)}</span></div>
        <div class="kpi-sub">${esc(t.kpiGhostGuardSub(geo.blockedRuns, geo.excludedRuns, translateState(geo.overallCoverageVerdict, lang)))}</div>
      </div>
    </div>

    <div class="notice ${geo.overallCoverageVerdict === 'COMPLETE' ? 'pass' : 'danger'}">
      <strong>${esc(t.guardTitle)}</strong> ${esc(t.guardBody(geo.blockedRuns, geo.excludedRuns))}
    </div>

    <div class="split-2">
      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.matrixTitle)}</h2>
              <p>${esc(t.matrixSub)}</p>
            </div>
          </div>
          <div class="filters">
            <select id="f-geo-engine" aria-label="${esc(t.colEngine)}">
              <option value="all"${state.geoEngine === 'all' ? ' selected' : ''}>${esc(t.allEngines(engines.length))}</option>
              ${engines.map((e) => `<option value="${esc(e)}"${state.geoEngine === e ? ' selected' : ''}>${esc(e)}</option>`).join('')}
            </select>
            <select id="f-geo-state" aria-label="${esc(t.colState)}">
              <option value="all"${state.geoState === 'all' ? ' selected' : ''}>${esc(t.allStates(geo.totalRuns))}</option>
              ${['ClaimSupported', 'Retrieved', 'Contradicted', 'Stale', 'GhostCited', 'Mentioned', 'Unknown', 'Blocked']
                .map((s) => `<option value="${s}"${state.geoState === s ? ' selected' : ''}>${esc(translateState(s, lang))}</option>`)
                .join('')}
            </select>
            <input id="f-geo-query" type="search" placeholder="${esc(t.searchPlaceholder)}" value="${esc(state.geoQuery)}" aria-label="${esc(t.searchPlaceholder)}">
          </div>
          <div class="svg-box" style="margin-bottom:12px;">${renderGeoEngineChart(geo, lang)}</div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>${esc(t.colPrompt)}</th>
                  <th>${esc(t.colEngine)}</th>
                  <th>${esc(t.colRuns)}</th>
                  <th>${esc(t.colStability)}</th>
                </tr>
              </thead>
              <tbody>
                ${[...condMap.values()]
                  .map((runs) => {
                    const first = runs[0]!;
                    const sup = runs.filter((r) => r.claimSupport === 'ClaimSupported').length;
                    const foundIn = runs.filter((r) => r.foundInUncited).length;
                    const blk = runs.filter((r) => r.coverageState !== 'Checked').length;
                    const fanOut = [...new Set(runs.flatMap((r) => r.fanOutQueries))];
                    return `<tr>
                      <td>
                        <div class="mono" style="font-weight:700">${esc(first.prompt_id)} · ${esc(first.target_url)}</div>
                        <div style="color:var(--ink-muted)">${esc(first.prompt_text)}</div>
                        ${
                          fanOut.length
                            ? `<div class="fanout-row" title="${esc(t.fanOutPrefix)}">${fanOut
                                .map((fq) => `<span class="fanout-chip">↳ ${esc(fq)}</span>`)
                                .join('')}</div>`
                            : ''
                        }
                      </td>
                      <td style="white-space:nowrap">${esc(first.engine)}<br><span class="mono" style="color:var(--ink-faint)">${esc(first.model_version)}</span></td>
                      <td>
                        <div class="run-strip">
                          ${runs
                            .map(
                              (r) => `<button type="button" class="run-chip ${stateBadgeClass(r.lifecycleState)}${r.evidence_id === selectedObs.evidence_id ? ' active' : ''}" data-ev="${esc(r.evidence_id)}">${esc(t.runLabel(r.run_idx))}: ${esc(translateState(r.lifecycleState, lang))}</button>`,
                            )
                            .join('')}
                        </div>
                      </td>
                      <td>
                        <span class="badge ${blk === runs.length ? 'b-blocked' : sup >= 2 ? 'b-pass' : 'b-warn'}">
                          ${blk === runs.length ? esc(t.stabilityBlocked(blk, runs.length)) : esc(t.stabilitySupported(sup, runs.length))}
                        </span>
                        ${foundIn > 0 ? `<div style="margin-top:4px;"><span class="badge b-retrieved">${esc(t.stabilityFoundIn(foundIn))}</span></div>` : ''}
                      </td>
                    </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.inspectorTitle)}</h2>
              <p>${esc(t.inspectorSub(selectedObs.evidence_id))}</p>
            </div>
            <span class="badge ${stateBadgeClass(selectedObs.lifecycleState)}">${esc(translateState(selectedObs.lifecycleState, lang))}</span>
          </div>
          <div class="inspector-kv">
            <div class="inspector-k">${esc(t.kCondition)}</div>
            <div class="inspector-v mono">${esc(selectedObs.prompt_id)} · ${esc(selectedObs.engine)} · #${selectedObs.run_idx}</div>
            <div class="inspector-k">${esc(t.kCoverageGuard)}</div>
            <div class="inspector-v"><span class="badge ${stateBadgeClass(selectedObs.coverageState)}">${esc(translateState(selectedObs.coverageState, lang))}</span> ${selectedObs.blocked_reason ? esc(selectedObs.blocked_reason) : ''}</div>
            <div class="inspector-k">${esc(t.kTriLabel)}</div>
            <div class="inspector-v">${esc(t.presenceLabel)}: <strong>${esc(translateState(selectedObs.presence, lang))}</strong> · ${esc(t.supportLabel)}: <strong>${esc(translateState(selectedObs.claimSupport, lang))}</strong>${selectedObs.ghostCitation ? ` · <span class="badge b-warn">${esc(t.ghostBadge)}</span>` : ''}</div>
            <div class="inspector-k">${esc(t.kFanOut)}</div>
            <div class="inspector-v">${selectedObs.fanOutQueries.length ? `<div class="fanout-row">${selectedObs.fanOutQueries.map((fq) => `<span class="fanout-chip">${esc(fq)}</span>`).join('')}</div>` : `<span style="color:var(--ink-faint)">${esc(t.noFanOut)}</span>`}</div>
            <div class="inspector-k">${esc(t.kRetrievedUrls)}</div>
            <div class="inspector-v mono">${selectedObs.retrievedUrls.length ? selectedObs.retrievedUrls.map((u) => esc(u)).join('<br>') : `<span style="color:var(--ink-faint)">${esc(t.noRetrieved)}</span>`}</div>
            <div class="inspector-k">${esc(t.kPinnedSha)}</div>
            <div class="inspector-v mono">${esc(selectedObs.page_version_sha)} ${selectedObs.current_page_version_sha && selectedObs.current_page_version_sha !== selectedObs.page_version_sha ? esc(t.staleSuffix(selectedObs.current_page_version_sha)) : esc(t.matchesCurrent)}</div>
            <div class="inspector-k">${esc(t.kClaimHash)}</div>
            <div class="inspector-v mono">${esc(selectedObs.claim_hash.slice(0, 24))}…</div>
            <div class="inspector-k">${esc(t.kSnapshotSha)}</div>
            <div class="inspector-v mono">${esc(selectedObs.evidence_snapshot_sha256.slice(0, 24))}…</div>
            <div class="inspector-k">${esc(t.kExpectedClaim)}</div>
            <div class="inspector-v">${esc(selectedObs.expected_claim)}</div>
            <div class="inspector-k">${esc(t.kObservedAnswer)}</div>
            <div class="inspector-v">${selectedObs.answer_excerpt ? `<div class="blockquote">${esc(selectedObs.answer_excerpt)}</div>` : `<span style="color:var(--ink-faint)">${esc(t.noAnswerReturned)}</span>`}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.queueTitle(geo.revisionQueue.length))}</h2>
              <p>${esc(t.queueSub)}</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:240px;overflow-y:auto;">
            <table>
              <thead>
                <tr><th>${esc(t.colId)}</th><th>${esc(t.colState)}</th><th>${esc(t.colReason)}</th></tr>
              </thead>
              <tbody>
                ${geo.revisionQueue
                  .slice(0, 12)
                  .map(
                    (q) => `<tr class="clickable${q.evidence_id === selectedObs.evidence_id ? ' selected' : ''}" data-ev="${esc(q.evidence_id)}">
                      <td class="mono">${esc(q.prompt_id)}/R${q.run_idx}<br><span style="color:var(--ink-faint)">${esc(q.engine)}</span></td>
                      <td><span class="badge ${stateBadgeClass(q.lifecycleState)}">${esc(translateState(q.lifecycleState, lang))}</span></td>
                      <td>${esc(q.reason)}</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.botLogTitle)}</h2>
            <p>${esc(t.botLogSub(botLogs.matchedBotRows, botLogs.totalLogRows, botLogs.alignedCount, botLogs.disallowedServed200Count, botLogs.allowedWafBlockedCount))}</p>
          </div>
          <span class="badge ${botLogs.mismatchCount > 0 ? 'b-fail' : 'b-pass'}">${botLogs.mismatchCount} ${lang === 'zh' ? '条偏差' : 'mismatches'}</span>
        </div>
        <div class="notice info" style="margin-bottom:10px;">${esc(t.botLogDisclaimer)}</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${esc(t.colBot)}</th>
                <th>${esc(t.colCategory)}</th>
                <th class="num">${esc(t.colHits)}</th>
                <th class="num">${esc(t.col2xx)}</th>
                <th class="num">${esc(t.col403_429)}</th>
                <th class="num">${esc(t.colDisallowed200)}</th>
                <th class="num">${esc(t.colAllowedWaf)}</th>
                <th>${esc(t.colVerdict)}</th>
              </tr>
            </thead>
            <tbody>
              ${botLogs.byBot
                .map(
                  (b) => `<tr>
                    <td class="mono" style="font-weight:700">${esc(b.userAgent)}</td>
                    <td><span class="badge b-info">${esc(translateState(b.category, lang))}</span></td>
                    <td class="num">${b.totalHits}</td>
                    <td class="num">${b.status2xx}</td>
                    <td class="num">${b.status403_429}</td>
                    <td class="num">${b.disallowedServed200 > 0 ? `<span class="badge b-fail">${b.disallowedServed200}</span>` : '0'}</td>
                    <td class="num">${b.allowedWafBlocked > 0 ? `<span class="badge b-fail">${b.allowedWafBlocked}</span>` : '0'}</td>
                    <td><span class="badge ${stateBadgeClass(b.verdict)}">${esc(translateState(b.verdict, lang))}</span></td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <h3 style="margin:14px 0 8px;font-size:13px;">${esc(t.mismatchTableTitle)}</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>${esc(t.colBot)}</th><th>${esc(t.colPathStatus)}</th><th>${esc(t.colMismatchDetail)}</th></tr>
            </thead>
            <tbody>
              ${
                botLogs.mismatches.length
                  ? botLogs.mismatches
                      .map(
                        (m) => `<tr>
                          <td class="mono" style="font-weight:700">${esc(m.matchedBot)}<br><span style="color:var(--ink-faint);font-weight:400">${esc(m.asn ?? '')}</span></td>
                          <td class="mono">${esc(m.path)}<br><span class="badge b-fail">HTTP ${m.status}</span></td>
                          <td><span class="badge b-fail">${esc(m.mismatchType)}</span><div style="margin-top:3px;">${esc(m.detail)}</div></td>
                        </tr>`,
                      )
                      .join('')
                  : `<tr><td colspan="3">${esc(t.noMismatches)}</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.crawlerTitle)}</h2>
            <p>${esc(t.crawlerSub)}</p>
          </div>
        </div>
        <div class="table-wrap" style="max-height:480px;overflow-y:auto;">
          <table>
            <thead>
              <tr><th>${esc(t.colCrawlerUa)}</th><th>${esc(t.colCategory)}</th><th>${esc(t.colTargetPath)}</th><th>${esc(t.colCoverageState)}</th><th>${esc(t.colMatchedRule)}</th></tr>
            </thead>
            <tbody>
              ${geo.crawlerAudit
                .map(
                  (c) => `<tr>
                    <td class="mono" style="font-weight:700">${esc(c.userAgent)}</td>
                    <td><span class="badge b-info">${esc(translateState(c.category, lang))}</span></td>
                    <td class="mono">${esc(c.path)}</td>
                    <td><span class="badge ${c.allowed ? 'b-pass' : 'b-blocked'}">${esc(c.allowed ? t.allowedChecked : t.disallowedExcluded)}</span></td>
                    <td class="mono">${esc(c.matchedRule)}</td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderLedgerTab(data: DemoDatasetBundle, state: AppState): string {
  const lang = state.lang;
  const t = getDict(lang).ledger;
  const ledger = data.ledgerReport;
  const filtered = ledger.matches.filter((m) => {
    if (state.ledgerLocale !== 'all' && m.locale !== state.ledgerLocale) return false;
    if (state.ledgerFlag !== 'all') {
      if (state.ledgerFlag === 'gap') {
        if (!m.gap) return false;
      } else if (state.ledgerFlag === 'linkOpp') {
        if (m.linkOpportunities.length === 0) return false;
      } else if (!m.flags.includes(state.ledgerFlag as never)) {
        return false;
      }
    }
    if (state.ledgerSearch.trim()) {
      const q = state.ledgerSearch.toLowerCase();
      if (!m.keyword.toLowerCase().includes(q) && !(m.primary?.url ?? '').toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => b.impressions - a.impressions);
  const selectedMatch: KeywordMatchResult =
    ledger.matches.find((m) => m.keyword === state.selectedKeyword) ??
    sorted[0] ??
    ledger.matches[0]!;

  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiQueries)}</div>
        <div class="kpi-value">${ledger.totalQueries}</div>
        <div class="kpi-sub">${esc(t.kpiQueriesSub(ledger.totalImpressions.toLocaleString(), ledger.totalClicks.toLocaleString()))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiSprintLowCtr)}</div>
        <div class="kpi-value">${ledger.flagCounts.sprint} / ${ledger.flagCounts['low-ctr']}</div>
        <div class="kpi-sub">${esc(t.kpiSprintLowCtrSub(ledger.flagCounts.sprint, ledger.flagCounts['low-ctr']))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiCannibalGap)}</div>
        <div class="kpi-value">${ledger.flagCounts.cannibalization} / ${ledger.flagCounts.gap}</div>
        <div class="kpi-sub">${esc(t.kpiCannibalGapSub(ledger.flagCounts.linkOpp, pct(ledger.usefulPageRate.rate)))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiGenAi)}</div>
        <div class="kpi-value">${ledger.genAiSummary.totalImpressions.toLocaleString()}</div>
        <div class="kpi-sub">${esc(t.kpiGenAiSub(ledger.genAiSummary.totalClicks))}<strong>${esc(t.posOmitted)}</strong></div>
      </div>
    </div>

    <div class="notice info">
      <strong>${esc(t.genAiNoticeTitle)}</strong> ${esc(t.genAiNoticeBody)}
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.matrixTitle(sorted.length))}</h2>
            <p>${esc(t.matrixSub)}</p>
          </div>
        </div>
        <div class="svg-box" style="margin-bottom:12px;">${renderCtrBaselineChart(ledger.bucketBaselines, lang)}</div>
        <div class="filters">
          <select id="f-ledger-flag" aria-label="${esc(t.colFlags)}">
            <option value="all"${state.ledgerFlag === 'all' ? ' selected' : ''}>${esc(t.allOpps(ledger.matches.length))}</option>
            <option value="sprint"${state.ledgerFlag === 'sprint' ? ' selected' : ''}>${esc(t.flagSprint(ledger.flagCounts.sprint))}</option>
            <option value="low-ctr"${state.ledgerFlag === 'low-ctr' ? ' selected' : ''}>${esc(t.flagLowCtr(ledger.flagCounts['low-ctr']))}</option>
            <option value="cannibalization"${state.ledgerFlag === 'cannibalization' ? ' selected' : ''}>${esc(t.flagCannibal(ledger.flagCounts.cannibalization))}</option>
            <option value="declining"${state.ledgerFlag === 'declining' ? ' selected' : ''}>${esc(t.flagDeclining(ledger.flagCounts.declining))}</option>
            <option value="new"${state.ledgerFlag === 'new' ? ' selected' : ''}>${esc(t.flagNew(ledger.flagCounts.new))}</option>
            <option value="gap"${state.ledgerFlag === 'gap' ? ' selected' : ''}>${esc(t.flagGap(ledger.flagCounts.gap))}</option>
            <option value="linkOpp"${state.ledgerFlag === 'linkOpp' ? ' selected' : ''}>${esc(t.flagLinkOpp(ledger.flagCounts.linkOpp))}</option>
          </select>
          <select id="f-ledger-locale" aria-label="${esc(t.colLoc)}">
            <option value="all"${state.ledgerLocale === 'all' ? ' selected' : ''}>${esc(t.allLocales)}</option>
            <option value="en"${state.ledgerLocale === 'en' ? ' selected' : ''}>en</option>
            <option value="zh-CN"${state.ledgerLocale === 'zh-CN' ? ' selected' : ''}>zh-CN</option>
          </select>
          <input id="f-ledger-search" type="search" placeholder="${esc(t.searchPlaceholder)}" value="${esc(state.ledgerSearch)}" aria-label="${esc(t.searchPlaceholder)}">
        </div>
        <div class="table-wrap" style="max-height:420px;overflow-y:auto;">
          <table>
            <thead>
              <tr><th>${esc(t.colQuery)}</th><th>${esc(t.colLoc)}</th><th class="num">${esc(t.colImp)}</th><th class="num">${esc(t.colCtr)}</th><th class="num">${esc(t.colPos)}</th><th>${esc(t.colFlags)}</th><th>${esc(t.colOwningPage)}</th></tr>
            </thead>
            <tbody>
              ${sorted
                .slice(0, 60)
                .map(
                  (m) => `<tr class="clickable${m.keyword === selectedMatch.keyword ? ' selected' : ''}" data-kw="${esc(m.keyword)}">
                    <td style="font-weight:600">${esc(m.keyword)}</td>
                    <td class="mono">${esc(m.locale)}</td>
                    <td class="num">${m.impressions}</td>
                    <td class="num">${pct(m.ctr)}</td>
                    <td class="num">${m.position.toFixed(1)}</td>
                    <td>${m.gap ? `<span class="badge b-fail">${esc(t.gapBadge)}</span> ` : ''}${m.flags.map((f) => `<span class="badge ${stateBadgeClass(f)}">${esc(translateState(f, lang))}</span>`).join(' ') || `<span class="badge b-pass">${esc(t.healthyBadge)}</span>`}</td>
                    <td class="mono">${m.primary ? esc(m.primary.url) : `<span style="color:var(--fail)">${esc(t.noAnswerablePage)}</span>`}</td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.gateTitle)}</h2>
              <p><span class="mono">${esc(selectedMatch.intent)}</span> · ${esc(selectedMatch.locale)}</p>
            </div>
            <span class="badge ${selectedMatch.answerabilityGate.gatePassed ? 'b-pass' : 'b-warn'}">${esc(translateState(selectedMatch.answerabilityGate.proposedAction, lang))}</span>
          </div>
          <div style="font-weight:700;font-size:14px;margin-bottom:6px;">${esc(selectedMatch.keyword)}</div>
          <div class="svg-box" style="margin-bottom:10px;">${renderSparkline(selectedMatch.weekly, lang)}</div>
          <div class="inspector-kv">
            <div class="inspector-k">${esc(t.q1Demand)}</div>
            <div class="inspector-v"><span class="badge ${selectedMatch.answerabilityGate.q1_demandEvidence.passed ? 'b-pass' : 'b-fail'}">${esc(selectedMatch.answerabilityGate.q1_demandEvidence.passed ? t.passBadge : t.failBadge)}</span> ${esc(selectedMatch.answerabilityGate.q1_demandEvidence.detail)}</div>
            <div class="inspector-k">${esc(t.q2Coverage)}</div>
            <div class="inspector-v"><span class="badge ${selectedMatch.answerabilityGate.q2_existingCoverage.passed ? 'b-pass' : 'b-info'}">${esc(selectedMatch.answerabilityGate.q2_existingCoverage.passed ? t.newGapBadge : t.coveredBadge)}</span> ${esc(selectedMatch.answerabilityGate.q2_existingCoverage.detail)}</div>
            <div class="inspector-k">${esc(t.q3OwnerExit)}</div>
            <div class="inspector-v"><span class="badge ${selectedMatch.answerabilityGate.q3_ownershipAndExit.passed ? 'b-pass' : 'b-fail'}">${esc(selectedMatch.answerabilityGate.q3_ownershipAndExit.passed ? t.passBadge : t.blockedBadge)}</span> ${esc(selectedMatch.answerabilityGate.q3_ownershipAndExit.detail)}</div>
            <div class="inspector-k">${esc(t.observedUrls)}</div>
            <div class="inspector-v">${selectedMatch.pages.map((p) => `<div class="mono">${esc(p.page || (lang === 'zh' ? '(CSV 未含 Page 列)' : '(no Page column in CSV)'))} (${p.impressions} imp, pos ${p.position.toFixed(1)})</div>`).join('')}</div>
            <div class="inspector-k">${esc(t.internalLinks)}</div>
            <div class="inspector-v">${selectedMatch.linkOpportunities.length ? selectedMatch.linkOpportunities.map((u) => `<span class="mono">${esc(u)}</span>`).join(', ') : `<span style="color:var(--ink-faint)">${esc(t.noLinkOpps)}</span>`}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.genAiPanelTitle)}</h2>
              <p>${esc(t.genAiPanelSub)}</p>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>${esc(t.colSurface)}</th><th>${esc(t.colLoc)}</th><th class="num">${esc(t.colImp)}</th><th class="num">${esc(t.colClicks)}</th><th class="num">${esc(t.colPos)}</th><th>${esc(t.colSampleNote)}</th></tr></thead>
              <tbody>
                ${ledger.genAiSummary.rows
                  .map(
                    (g) => `<tr>
                      <td class="mono" style="font-weight:700">${esc(g.surface)}</td>
                      <td class="mono">${esc(g.locale)}</td>
                      <td class="num">${g.impressions.toLocaleString()}</td>
                      <td class="num">${g.clicks}</td>
                      <td class="num"><span class="badge b-blocked">${esc(t.posNA)}</span></td>
                      <td>${g.groundingQuerySample ? `<div class="mono">"${esc(g.groundingQuerySample)}" (${g.citationSharePct}%)</div>` : ''}<span style="color:var(--ink-muted)">${esc(g.note)}</span></td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderContractTab(data: DemoDatasetBundle, state: AppState): string {
  const lang = state.lang;
  const t = getDict(lang).contract;
  const c = data.contractReport;
  const mig = data.migrationReport;
  const llms = c.llmsTxtReport;
  const filteredPages = c.pages.filter((p) => {
    if (state.contractLocale !== 'all' && p.locale !== state.contractLocale) return false;
    if (state.contractStatus !== 'all' && p.status !== state.contractStatus) return false;
    return true;
  });
  const selectedPage: PageContractRecord =
    c.pages.find((p) => p.route === state.selectedRoute) ??
    filteredPages.find((p) => p.status === 'Fail') ??
    filteredPages[0] ??
    c.pages[0]!;

  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiPages)}</div>
        <div class="kpi-value">${c.checkedPages}</div>
        <div class="kpi-sub">${esc(t.kpiPagesSub(c.indexablePages, c.noindexPages, c.sitemapUrls))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiGate)}</div>
        <div class="kpi-value">${c.passCount} ${esc(translateState('Pass', lang))} / <span style="color:var(--fail)">${c.failCount} ${esc(translateState('Fail', lang))}</span></div>
        <div class="kpi-sub">${esc(t.kpiGateSub(c.checkedPages - c.passCount - c.failCount, c.errors.length))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiTitleOg)}</div>
        <div class="kpi-value">&le; ${c.titleBudget} cols</div>
        <div class="kpi-sub">${esc(t.kpiTitleOgSub)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiMigration)}</div>
        <div class="kpi-value">${pct(mig.mappingCoverage)}</div>
        <div class="kpi-sub">${esc(t.kpiMigrationSub(mig.testedActions, mig.totalOldUrls, mig.chains.length, mig.canonicalConflicts.length))}</div>
      </div>
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.matrixTitle(filteredPages.length))}</h2>
            <p>${esc(t.matrixSub(c.origin))}</p>
          </div>
        </div>
        <div class="filters">
          <select id="f-contract-locale" aria-label="${esc(t.allLocales(c.checkedPages))}">
            <option value="all"${state.contractLocale === 'all' ? ' selected' : ''}>${esc(t.allLocales(c.checkedPages))}</option>
            <option value="zh-CN"${state.contractLocale === 'zh-CN' ? ' selected' : ''}>zh-CN (24)</option>
            <option value="en"${state.contractLocale === 'en' ? ' selected' : ''}>en (24)</option>
          </select>
          <select id="f-contract-status" aria-label="${esc(t.allStatuses)}">
            <option value="all"${state.contractStatus === 'all' ? ' selected' : ''}>${esc(t.allStatuses)}</option>
            <option value="Fail"${state.contractStatus === 'Fail' ? ' selected' : ''}>${esc(t.statusFail(c.failCount))}</option>
            <option value="Pass"${state.contractStatus === 'Pass' ? ' selected' : ''}>${esc(t.statusPass(c.passCount))}</option>
            <option value="Excluded"${state.contractStatus === 'Excluded' ? ' selected' : ''}>${esc(t.statusExcluded)}</option>
          </select>
        </div>
        <div class="table-wrap" style="max-height:460px;overflow-y:auto;">
          <table>
            <thead>
              <tr><th>${esc(t.colRoute)}</th><th>${esc(t.colStatus)}</th><th class="num">${esc(t.colTitleCols)}</th><th>${esc(t.colHreflang)}</th><th class="num">${esc(t.colSsrChars)}</th><th>${esc(t.colIssues)}</th></tr>
            </thead>
            <tbody>
              ${filteredPages
                .map(
                  (p) => `<tr class="clickable${p.route === selectedPage.route ? ' selected' : ''}" data-route="${esc(p.route)}">
                    <td class="mono" style="font-weight:600">${esc(p.route)}</td>
                    <td><span class="badge ${stateBadgeClass(p.status)}">${esc(translateState(p.status, lang))}</span></td>
                    <td class="num"><span class="${p.titleWithinBudget ? '' : 'badge b-fail'}">${p.titleWidth}/${c.titleBudget}</span></td>
                    <td><span class="badge ${p.hreflangSymmetric ? 'b-pass' : 'b-fail'}">${esc(p.hreflangSymmetric ? t.symLabel : t.asymLabel)}</span></td>
                    <td class="num"><span class="${p.ssrReadable || p.noindex ? '' : 'badge b-fail'}">${p.ssrBodyChars}</span></td>
                    <td>${p.issues.length ? p.issues.map((i) => `<span class="badge b-fail">${esc(i.code)}</span>`).join(' ') : `<span style="color:var(--ink-faint)">${esc(t.cleanLabel)}</span>`}</td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.inspectorTitle)}</h2>
              <p class="mono">${esc(selectedPage.route)}</p>
            </div>
            <span class="badge ${stateBadgeClass(selectedPage.status)}">${esc(translateState(selectedPage.status, lang))}</span>
          </div>
          <div class="inspector-kv">
            <div class="inspector-k">${esc(t.kTitle(selectedPage.titleWidth))}</div>
            <div class="inspector-v">${esc(selectedPage.title)}</div>
            <div class="inspector-k">${esc(t.kCanonical)}</div>
            <div class="inspector-v mono">${esc(selectedPage.canonical)} (${esc(selectedPage.canonicalValid ? t.validWord : t.invalidWord)})</div>
            <div class="inspector-k">${esc(t.kSitemapRobots)}</div>
            <div class="inspector-v">inSitemap=${String(selectedPage.inSitemap)} · noindex=${String(selectedPage.noindex)}</div>
            <div class="inspector-k">${esc(t.kJsonLdH1)}</div>
            <div class="inspector-v">${selectedPage.jsonLdTypes.join(', ') || 'None'} · h1Count=${selectedPage.h1Count}</div>
            <div class="inspector-k">${esc(t.kOgBytes)}</div>
            <div class="inspector-v mono">${selectedPage.ogImageDims ? esc(t.verifiedDims(selectedPage.ogImageDims.width, selectedPage.ogImageDims.height)) : 'N/A'}</div>
            <div class="inspector-k">${esc(t.kIssues)}</div>
            <div class="inspector-v">${selectedPage.issues.length ? selectedPage.issues.map((i) => `<div style="color:var(--fail);margin-bottom:4px;"><strong>${esc(i.code)}:</strong> ${esc(i.message)}</div>`).join('') : `<span style="color:var(--pass)">${esc(t.allCleanMsg)}</span>`}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.migTitle)}</h2>
              <p>${esc(t.migSub(mig.passedActions, mig.totalOldUrls))}</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:240px;overflow-y:auto;">
            <table>
              <thead><tr><th>${esc(t.colOldUrl)}</th><th>${esc(t.colNewUrl)}</th><th class="num">${esc(t.colHops)}</th><th>${esc(t.colStatus)}</th><th>${esc(t.colAuditNotes)}</th></tr></thead>
              <tbody>
                ${mig.rows
                  .map(
                    (r) => `<tr>
                      <td class="mono">${esc(r.old_url)}</td>
                      <td class="mono">${esc(r.new_url || r.action)}</td>
                      <td class="num">${r.hops}</td>
                      <td><span class="badge ${stateBadgeClass(r.status)}">${esc(translateState(r.status, lang))}</span></td>
                      <td>${r.issues.length ? `<span style="color:var(--fail)">${esc(r.issues.join(' '))}</span>` : `<span style="color:var(--ink-muted)">${esc(r.test_case)}</span>`}</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>${esc(t.llmsTitle)}</h2>
          <p>${llms.present ? esc(t.llmsSummary(llms.validCount, llms.totalLinks, llms.deadLinkCount, llms.noindexLinkCount, llms.canonicalMismatchCount)) : esc(t.llmsNotFound)}</p>
        </div>
        <span class="badge ${llms.deadLinkCount + llms.noindexLinkCount + llms.canonicalMismatchCount > 0 ? 'b-fail' : 'b-pass'}">${llms.validCount}/${llms.totalLinks} ${esc(translateState('Valid', lang))}</span>
      </div>
      <div class="notice info" style="margin-bottom:10px;">${esc(t.llmsNotice)}</div>
      ${
        llms.present && llms.links.length
          ? `<div class="table-wrap">
              <table>
                <thead>
                  <tr><th>${esc(t.colLlmsUrl)}</th><th>${esc(t.colLlmsRoute)}</th><th>${esc(t.colLlmsCanonical)}</th><th>${esc(t.colStatus)}</th><th>${esc(t.colLlmsDetail)}</th></tr>
                </thead>
                <tbody>
                  ${llms.links
                    .map(
                      (l) => `<tr>
                        <td class="mono">${esc(l.url)}</td>
                        <td class="mono">${esc(l.resolvedRoute ?? '—')}</td>
                        <td class="mono">${esc(l.canonicalUrl ?? '—')}</td>
                        <td><span class="badge ${stateBadgeClass(l.status)}">${esc(translateState(l.status, lang))}</span></td>
                        <td>${esc(l.detail)}</td>
                      </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          : ''
      }
    </div>
  `;
}

function renderExperimentsTab(data: DemoDatasetBundle, state: AppState): string {
  const lang = state.lang;
  const t = getDict(lang).experiments;
  const exp = data.experiments[state.selectedExpIdx] ?? data.experiments[0]!;
  const triage = data.triagePacket;

  return `
    <div class="filters" style="margin-bottom:14px;">
      ${data.experiments
        .map(
          (e, idx) => `<button type="button" class="btn${idx === state.selectedExpIdx ? ' active' : ''}" data-exp="${idx}">${esc(e.experimentId)}: ${esc(translateState(e.verdict, lang))}</button>`,
        )
        .join('')}
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiSrm)} (<span style="text-transform:none">&alpha;=${exp.srm.alpha}</span>)</div>
        <div class="kpi-value" style="color:${exp.srm.passed ? 'var(--pass)' : 'var(--fail)'}">${esc(exp.srm.passed ? t.srmPassed : t.srmBlocked)}</div>
        <div class="kpi-sub">${esc(t.srmSub((exp.srm.observedRatio * 100).toFixed(1), exp.srm.chiSquare.toFixed(2), exp.srm.pValue < 0.001 ? exp.srm.pValue.toExponential(2) : exp.srm.pValue.toFixed(3)))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiLag)}</div>
        <div class="kpi-value">${exp.timelineCheck.postIndexDays.toFixed(0)}d <span style="font-size:14px;color:var(--ink-muted)">${esc(t.postIndexUnit)}</span></div>
        <div class="kpi-sub">${esc(t.lagSub(exp.timelineCheck.crawlLagDays.toFixed(0), exp.timelineCheck.indexLagDays.toFixed(0), exp.timelineCheck.minPostIndexDays))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiCuped)}</div>
        <div class="kpi-value">${exp.upliftBlocked || !exp.cupedMetrics ? `<span style="color:var(--fail)">${esc(t.cupedRefused)}</span>` : `+${exp.cupedMetrics.adjustedUpliftPct.toFixed(2)}%`}</div>
        <div class="kpi-sub">${exp.upliftBlocked || !exp.cupedMetrics ? esc(t.cupedBlockedSub) : esc(t.cupedSub(exp.cupedMetrics.varianceReductionPct.toFixed(1), exp.cupedMetrics.ci95LowPct.toFixed(1), exp.cupedMetrics.ci95HighPct.toFixed(1)))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiVerdict)}</div>
        <div class="kpi-value"><span class="badge ${stateBadgeClass(exp.verdict)}" style="font-size:15px;padding:4px 10px;">${esc(translateState(exp.verdict, lang))}</span></div>
        <div class="kpi-sub">${esc(t.verdictSub(exp.owner, exp.protocolHash.slice(0, 10)))}</div>
      </div>
    </div>

    <div class="notice ${exp.upliftBlocked ? 'danger' : 'pass'}">
      <strong>${esc(exp.experimentId)} (${esc(exp.title)}):</strong> ${esc(exp.verdictReason)}
      ${exp.contamination.warning ? `<div style="margin-top:4px;"><strong>${esc(t.contaminationLogPrefix)}</strong> ${esc(exp.contamination.warning)}</div>` : ''}
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.timelineTitle)}</h2>
            <p>deployed_at (${esc(exp.timestamps.deployed_at.slice(0, 10))}) &rarr; crawled_at (${esc(exp.timestamps.crawled_at.slice(0, 10))}) &rarr; indexed_at (${esc(exp.timestamps.indexed_at.slice(0, 10))}) &rarr; observed_at (${esc(exp.timestamps.observed_at.slice(0, 10))})</p>
          </div>
        </div>
        <div class="svg-box">${renderExperimentTimelineChart(exp, lang)}</div>
        <div class="table-wrap" style="margin-top:12px;">
          <table>
            <thead><tr><th>${esc(t.colIntegrityCheck)}</th><th>${esc(t.colStatus)}</th><th>${esc(t.colDetail)}</th></tr></thead>
            <tbody>
              <tr>
                <td>${esc(t.frozenSpecSha)}</td>
                <td><span class="badge ${exp.freezeVerified ? 'b-pass' : 'b-fail'}">${esc(exp.freezeVerified ? t.verifiedBadge : t.tamperedBadge)}</span></td>
                <td class="mono">${esc(exp.protocolHash)}</td>
              </tr>
              <tr>
                <td>${esc(t.versionRolloutMatch)}</td>
                <td><span class="badge ${exp.versionCheck.passed ? 'b-pass' : 'b-fail'}">${pct(exp.versionCheck.consistencyRate)}</span></td>
                <td>${esc(t.versionMinDetail(pct(exp.versionCheck.minRequired)))}</td>
              </tr>
              ${exp.guardrails
                .map(
                  (g) => `<tr>
                    <td>${esc(t.guardrailPrefix)} <span class="mono">${esc(g.metric)}</span></td>
                    <td><span class="badge ${g.passed ? 'b-pass' : 'b-fail'}">${g.deltaPct >= 0 ? '+' : ''}${g.deltaPct.toFixed(2)}%</span></td>
                    <td>${esc(t.guardrailDetail(g.maxDegradationPct, g.treatmentMean.toFixed(2), g.controlMean.toFixed(2)))}</td>
                  </tr>`,
                )
                .join('')}
              ${exp.contamination.events
                .map(
                  (ev) => `<tr>
                    <td>${esc(t.contaminationPrefix)} <span class="mono">${esc(ev.type)}</span></td>
                    <td><span class="badge b-warn">${esc(t.sliceShare(ev.affectedSharePct))}</span></td>
                    <td>${esc(ev.description)}</td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.triageTitle(triage.incidentId))}</h2>
              <p>${esc(t.triageSub)}</p>
            </div>
            <span class="badge b-info">${esc(t.negEvidenceBadge(triage.negativeEvidenceCount))}</span>
          </div>
          <div style="font-size:12.5px;margin-bottom:10px;"><strong>${esc(t.primaryFinding)}</strong> ${esc(triage.primaryHypothesis)}</div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>${esc(t.colLayer)}</th><th>${esc(t.colStatus)}</th><th>${esc(t.colEvidence)}</th></tr></thead>
              <tbody>
                ${triage.steps
                  .map(
                    (s) => `<tr>
                      <td style="font-weight:600">${esc(translateTriageLayer(s.id, s.label, lang))}</td>
                      <td><span class="badge ${stateBadgeClass(s.status)}">${esc(translateState(s.status, lang))}</span></td>
                      <td>${esc(s.summary)}</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.queueTitle)}</h2>
              <p>${esc(t.queueSub(pct(triage.indexingQueueSummary.retryRate), pct(triage.indexingQueueSummary.deadLetterRate)))}</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:210px;overflow-y:auto;">
            <table>
              <thead><tr><th>${esc(t.colUrl)}</th><th>${esc(t.colStatus)}</th><th>${esc(t.colErrorClass)}</th><th>${esc(t.colEvidence)}</th></tr></thead>
              <tbody>
                ${triage.indexingQueueSummary.items
                  .map(
                    (item) => `<tr>
                      <td class="mono">${esc(item.url.replace(/^https?:\/\/[^/]+/u, ''))}</td>
                      <td><span class="badge ${stateBadgeClass(item.state)}">${esc(translateState(item.state, lang))}</span></td>
                      <td class="mono">${esc(item.errorClass)}</td>
                      <td>${esc(item.evidenceNote)}</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderImportBar(
  state: AppState,
  summaries: LocalImportSummary[],
  importError: string | null,
): string {
  const dict = getDict(state.lang);
  const ib = dict.importBar;
  const hasStatus = summaries.length > 0 || Boolean(importError);

  return `
    <section class="import-bar" id="local-dropzone" aria-label="${esc(ib.importBtn)}">
      <div class="import-row">
        <div class="import-lead">
          <label for="local-file-input" class="btn btn-vermilion">${esc(ib.importBtn)}</label>
          <input id="local-file-input" type="file" multiple accept=".csv,.txt,.jsonl,.ndjson,.json" class="sr-only">
          <span class="import-desc">${esc(ib.dropHint)}</span>
          <span class="import-formats">
            <span class="format-tag">Queries.csv</span>
            <span class="format-tag">robots.txt</span>
            <span class="format-tag">llms.txt</span>
            <span class="format-tag">bot-logs.jsonl</span>
          </span>
          <span class="mono" style="font-size:11px;color:var(--ink-faint);">${esc(ib.privacyNote)}</span>
        </div>
        <div class="import-actions">
          <button type="button" class="btn" id="btn-download-sample-csv">${esc(ib.downloadSampleBtn)}</button>
          <button type="button" class="btn" id="btn-reset-sample">${esc(ib.resetBtn)}</button>
        </div>
      </div>
      ${
        hasStatus
          ? `<div class="import-status-row">
              ${summaries
                .map(
                  (s) =>
                    `<span class="import-chip">✓ ${esc(s.filename)} — ${esc(state.lang === 'zh' ? s.detailZh : s.detailEn)}</span>`,
                )
                .join('')}
              ${importError ? `<span class="import-error" role="alert">${esc(importError)}</span>` : ''}
            </div>`
          : ''
      }
    </section>
  `;
}

function mount(): void {
  const baseData = loadEmbeddedData();
  const root = document.getElementById('app');
  if (!root) return;

  let data: DemoDatasetBundle = baseData;
  let activeRobotsTxt = baseData.robotsTxt ?? '';
  let activeBotLogRows: BotAccessLogRow[] = baseData.botLogRows ?? [];
  let importedSummaries: LocalImportSummary[] = [];
  let importError: string | null = null;

  const state: AppState = {
    tab: initialTab(),
    lang: initialLang(),
    theme: 'light',
    geoEngine: 'all',
    geoState: 'all',
    geoQuery: '',
    selectedEvidenceId: null,
    ledgerFlag: 'all',
    ledgerLocale: 'all',
    ledgerSearch: '',
    selectedKeyword: null,
    contractLocale: 'all',
    contractStatus: 'all',
    selectedRoute: null,
    selectedExpIdx: 0,
  };

  const render = () => {
    const activeEl = document.activeElement as HTMLInputElement | null;
    const focusId = activeEl?.id;
    const selStart =
      focusId === 'f-geo-query' || focusId === 'f-ledger-search'
        ? activeEl?.selectionStart ?? null
        : null;
    const selEnd =
      focusId === 'f-geo-query' || focusId === 'f-ledger-search'
        ? activeEl?.selectionEnd ?? null
        : null;

    const dict = getDict(state.lang);
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('lang', state.lang === 'zh' ? 'zh-CN' : 'en');
    document.title = dict.pageTitle;

    const tabs: { id: TabId; num: string; label: string }[] = [
      { id: 'geo', num: '1', label: dict.tabs.geo },
      { id: 'ledger', num: '2', label: dict.tabs.ledger },
      { id: 'contract', num: '3', label: dict.tabs.contract },
      { id: 'experiments', num: '4', label: dict.tabs.experiments },
    ];

    let body = '';
    if (state.tab === 'geo') body = renderGeoTab(data, state);
    else if (state.tab === 'ledger') body = renderLedgerTab(data, state);
    else if (state.tab === 'contract') body = renderContractTab(data, state);
    else body = renderExperimentsTab(data, state);

    root.innerHTML = `
      <div class="shell">
        <header class="topbar">
          <div class="brand-block">
            <div class="editorial-kicker">${esc(dict.editorialKicker)}</div>
            <h1>seo-geo-ledger</h1>
            <p>${esc(dict.brandSubtitle)}</p>
          </div>
          <div class="topbar-meta">
            ${
              importedSummaries.length > 0
                ? `<span class="pill pill-local">${esc(dict.localActivePill(importedSummaries.length))}</span>`
                : `<span class="pill">${esc(dict.summaryCounts(data.contractReport.checkedPages, data.ledgerReport.totalQueries, data.geoReport.totalRuns))}</span>`
            }
            <button type="button" class="btn" id="lang-toggle" aria-label="Switch language">${state.lang === 'zh' ? 'EN / 中文' : '中文 / EN'}</button>
            <button type="button" class="btn" id="theme-toggle">${esc(state.theme === 'light' ? dict.darkMode : dict.lightMode)}</button>
          </div>
        </header>

        <nav class="tabs" aria-label="Dashboard sections">
          ${tabs
            .map(
              (t) => `<button type="button" class="tab-btn${state.tab === t.id ? ' active' : ''}" data-tab="${t.id}"><span class="tab-num">${t.num}</span>${esc(t.label)}</button>`,
            )
            .join('')}
        </nav>

        ${renderImportBar(state, importedSummaries, importError)}

        <main>${body}</main>
      </div>
    `;

    bindEvents(render, state, {
      onFiles: async (files: FileList | File[]) => {
        const list = Array.from(files);
        if (list.length === 0) return;
        const ib = getDict(state.lang).importBar;
        importError = null;
        const touchedTabs = new Set<TabId>();

        for (const file of list) {
          try {
            const text = await file.text();
            const kind = detectLocalImportKind(file.name, text);
            if (kind === 'unknown') {
              importError = ib.unsupportedFile(file.name);
              continue;
            }
            if (kind === 'gsc-csv') {
              const res = applyGscCsvToBundle(data, text, file.name);
              data = res.bundle;
              state.ledgerFlag = 'all';
              state.ledgerLocale = 'all';
              state.ledgerSearch = '';
              state.selectedKeyword = data.ledgerReport.matches[0]?.keyword ?? null;
              importedSummaries = [
                ...importedSummaries.filter((s) => s.kind !== 'gsc-csv'),
                res.summary,
              ];
              touchedTabs.add('ledger');
            } else if (kind === 'robots-txt') {
              activeRobotsTxt = text;
              const res = applyRobotsTxtToBundle(
                data,
                baseData.geoReport,
                text,
                activeBotLogRows,
                file.name,
              );
              data = res.bundle;
              importedSummaries = [
                ...importedSummaries.filter((s) => s.kind !== 'robots-txt'),
                res.summary,
              ];
              touchedTabs.add('geo');
            } else if (kind === 'llms-txt') {
              const res = applyLlmsTxtToBundle(data, text, file.name);
              data = res.bundle;
              importedSummaries = [
                ...importedSummaries.filter((s) => s.kind !== 'llms-txt'),
                res.summary,
              ];
              touchedTabs.add('contract');
            } else if (kind === 'bot-logs-jsonl') {
              const res = applyBotLogsToBundle(data, text, activeRobotsTxt, file.name);
              data = res.bundle;
              activeBotLogRows = res.rows;
              importedSummaries = [
                ...importedSummaries.filter((s) => s.kind !== 'bot-logs-jsonl'),
                res.summary,
              ];
              touchedTabs.add('geo');
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            importError = ib.parseFailed(file.name, msg);
          }
        }

        if (touchedTabs.size === 1) {
          const [onlyTab] = touchedTabs;
          if (onlyTab) {
            state.tab = onlyTab;
            syncUrl(onlyTab, state.lang);
          }
        }
        render();
      },
      onDownloadSampleCsv: () => {
        const csv = createSampleGscCsv(state.lang);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = state.lang === 'zh' ? 'gsc-queries-sample-zh.csv' : 'gsc-queries-sample.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      },
      onResetSample: () => {
        data = baseData;
        activeRobotsTxt = baseData.robotsTxt ?? '';
        activeBotLogRows = baseData.botLogRows ?? [];
        importedSummaries = [];
        importError = null;
        state.geoEngine = 'all';
        state.geoState = 'all';
        state.geoQuery = '';
        state.selectedEvidenceId = null;
        state.ledgerFlag = 'all';
        state.ledgerLocale = 'all';
        state.ledgerSearch = '';
        state.selectedKeyword = null;
        state.contractLocale = 'all';
        state.contractStatus = 'all';
        state.selectedRoute = null;
        render();
      },
    });

    if (focusId === 'f-geo-query' || focusId === 'f-ledger-search') {
      const nextInput = document.getElementById(focusId) as HTMLInputElement | null;
      if (nextInput) {
        nextInput.focus();
        if (selStart !== null && selEnd !== null) {
          nextInput.setSelectionRange(selStart, selEnd);
        }
      }
    }
  };

  render();
}

function bindEvents(
  render: () => void,
  state: AppState,
  handlers: {
    onFiles: (files: FileList | File[]) => Promise<void>;
    onDownloadSampleCsv: () => void;
    onResetSample: () => void;
  },
): void {
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    render();
  });

  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'zh' : 'en';
    syncUrl(state.tab, state.lang);
    render();
  });

  const fileInput = document.getElementById('local-file-input') as HTMLInputElement | null;
  fileInput?.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      void handlers.onFiles(fileInput.files);
    }
  });

  const dropzone = document.getElementById('local-dropzone');
  if (dropzone) {
    dropzone.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', (e) => {
      if (!dropzone.contains(e.relatedTarget as Node | null)) {
        dropzone.classList.remove('drag-over');
      }
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        void handlers.onFiles(files);
      }
    });
  }

  document.getElementById('btn-download-sample-csv')?.addEventListener('click', () => {
    handlers.onDownloadSampleCsv();
  });

  document.getElementById('btn-reset-sample')?.addEventListener('click', () => {
    handlers.onResetSample();
  });

  for (const btn of document.querySelectorAll<HTMLElement>('[data-tab]')) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.tab as TabId;
      state.tab = next;
      syncUrl(next, state.lang);
      render();
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-ev]')) {
    el.addEventListener('click', () => {
      state.selectedEvidenceId = el.dataset.ev ?? null;
      render();
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-kw]')) {
    el.addEventListener('click', () => {
      state.selectedKeyword = el.dataset.kw ?? null;
      render();
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-route]')) {
    el.addEventListener('click', () => {
      state.selectedRoute = el.dataset.route ?? null;
      render();
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-exp]')) {
    el.addEventListener('click', () => {
      state.selectedExpIdx = Number(el.dataset.exp ?? 0);
      render();
    });
  }

  document.getElementById('f-geo-engine')?.addEventListener('change', (e) => {
    state.geoEngine = (e.target as HTMLSelectElement).value;
    render();
  });
  document.getElementById('f-geo-state')?.addEventListener('change', (e) => {
    state.geoState = (e.target as HTMLSelectElement).value;
    render();
  });
  document.getElementById('f-geo-query')?.addEventListener('input', (e) => {
    state.geoQuery = (e.target as HTMLInputElement).value;
    render();
  });

  document.getElementById('f-ledger-flag')?.addEventListener('change', (e) => {
    state.ledgerFlag = (e.target as HTMLSelectElement).value;
    render();
  });
  document.getElementById('f-ledger-locale')?.addEventListener('change', (e) => {
    state.ledgerLocale = (e.target as HTMLSelectElement).value;
    render();
  });
  document.getElementById('f-ledger-search')?.addEventListener('input', (e) => {
    state.ledgerSearch = (e.target as HTMLInputElement).value;
    render();
  });

  document.getElementById('f-contract-locale')?.addEventListener('change', (e) => {
    state.contractLocale = (e.target as HTMLSelectElement).value;
    render();
  });
  document.getElementById('f-contract-status')?.addEventListener('change', (e) => {
    state.contractStatus = (e.target as HTMLSelectElement).value;
    render();
  });
}

mount();
