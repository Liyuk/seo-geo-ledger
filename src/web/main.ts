import type {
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

type TabId = 'geo' | 'ledger' | 'contract' | 'experiments';

interface AppState {
  tab: TabId;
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
  if (['Pass', 'ClaimSupported', 'Adopt', 'Checked', 'checked_unchanged', 'validated', 'indexed'].includes(state)) {
    return 'b-pass';
  }
  if (['Contradicted', 'Fail', 'Rollback', 'BlockedBySRM', 'Refuted', 'anomaly_found', 'dead_letter', 'blocked'].includes(state)) {
    return 'b-fail';
  }
  if (['Stale', 'GhostCited', 'Extend', 'sprint', 'low-ctr', 'declining', 'cannibalization', 'retry'].includes(state)) {
    return 'b-warn';
  }
  if (['Blocked', 'Excluded', 'Unknown', 'NotMentioned', 'NotApplicable', 'unchecked', 'background_only'].includes(state)) {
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

function syncTabUrl(tab: TabId): void {
  const url = new URL(window.location.href);
  url.searchParams.set('tab', tab);
  window.history.replaceState({}, '', url.toString());
}

function renderGeoTab(data: DemoDatasetBundle, state: AppState): string {
  const geo = data.geoReport;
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
      if (
        !o.prompt_text.toLowerCase().includes(q) &&
        !o.target_url.toLowerCase().includes(q) &&
        !o.prompt_id.toLowerCase().includes(q)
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
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Mention Rate (Checked Runs)</div>
        <div class="kpi-value">${pct(geo.metrics.mentionRate.rate)}</div>
        <div class="kpi-sub">${geo.metrics.mentionRate.numerator}/${geo.metrics.mentionRate.denominator} runs mentioned brand</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Citation Rate (Checked Runs)</div>
        <div class="kpi-value">${pct(geo.metrics.citationRate.rate)}</div>
        <div class="kpi-sub">${geo.metrics.citationRate.numerator}/${geo.metrics.citationRate.denominator} runs included source link</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Claim Support Rate</div>
        <div class="kpi-value">${pct(geo.metrics.claimSupportRate.rate)}</div>
        <div class="kpi-sub">${geo.metrics.claimSupportRate.numerator}/${geo.metrics.claimSupportRate.denominator} checked (${pct(geo.metrics.citedSupportRate.rate)} of cited)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Ghost Citation &amp; Blocked Guard</div>
        <div class="kpi-value">${geo.metrics.ghostCitationRate.numerator}/${geo.metrics.ghostCitationRate.denominator} <span style="font-size:14px;color:var(--ink-muted)">ghost</span></div>
        <div class="kpi-sub">${geo.blockedRuns} WAF Blocked · ${geo.excludedRuns} robots Excluded · Verdict: ${esc(geo.overallCoverageVerdict)}</div>
      </div>
    </div>

    <div class="notice ${geo.overallCoverageVerdict === 'COMPLETE' ? 'pass' : 'danger'}">
      <strong>Audit Integrity Guard Active:</strong> ${esc(geo.policyStatement)}
      Blocked (${geo.blockedRuns}) and robots-Excluded (${geo.excludedRuns}) runs are physically prevented from coercing into <code>Pass</code> or <code>0</code>.
    </div>

    <div class="split-2">
      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>Multi-Engine Repeat-Run Evidence Matrix (N = 3 trials/condition)</h2>
              <p>Click any trial chip (R1/R2/R3) to inspect exact source-span SHA-256 and claim verification.</p>
            </div>
          </div>
          <div class="filters">
            <select id="f-geo-engine" aria-label="Filter by AI engine">
              <option value="all"${state.geoEngine === 'all' ? ' selected' : ''}>All Engines (${engines.length})</option>
              ${engines.map((e) => `<option value="${esc(e)}"${state.geoEngine === e ? ' selected' : ''}>${esc(e)}</option>`).join('')}
            </select>
            <select id="f-geo-state" aria-label="Filter by lifecycle state">
              <option value="all"${state.geoState === 'all' ? ' selected' : ''}>All States (${geo.totalRuns})</option>
              ${['ClaimSupported', 'Contradicted', 'Stale', 'GhostCited', 'Mentioned', 'Unknown', 'Blocked']
                .map((s) => `<option value="${s}"${state.geoState === s ? ' selected' : ''}>${s}</option>`)
                .join('')}
            </select>
            <input id="f-geo-query" type="search" placeholder="Search prompt or target URL..." value="${esc(state.geoQuery)}" aria-label="Search GEO prompts">
          </div>
          <div class="svg-box" style="margin-bottom:12px;">${renderGeoEngineChart(geo)}</div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Prompt</th>
                  <th>Engine</th>
                  <th>N=3 Repeat Runs</th>
                  <th>Stability</th>
                </tr>
              </thead>
              <tbody>
                ${[...condMap.values()]
                  .map((runs) => {
                    const first = runs[0]!;
                    const sup = runs.filter((r) => r.claimSupport === 'ClaimSupported').length;
                    const blk = runs.filter((r) => r.coverageState !== 'Checked').length;
                    return `<tr>
                      <td>
                        <div class="mono" style="font-weight:700">${esc(first.prompt_id)} · ${esc(first.target_url)}</div>
                        <div style="color:var(--ink-muted)">${esc(first.prompt_text)}</div>
                      </td>
                      <td style="white-space:nowrap">${esc(first.engine)}<br><span class="mono" style="color:var(--ink-faint)">${esc(first.model_version)}</span></td>
                      <td>
                        <div class="run-strip">
                          ${runs
                            .map(
                              (r) => `<button type="button" class="run-chip ${stateBadgeClass(r.lifecycleState)}${r.evidence_id === selectedObs.evidence_id ? ' active' : ''}" data-ev="${esc(r.evidence_id)}">R${r.run_idx}: ${esc(r.lifecycleState)}</button>`,
                            )
                            .join('')}
                        </div>
                      </td>
                      <td>
                        <span class="badge ${blk === runs.length ? 'b-blocked' : sup >= 2 ? 'b-pass' : 'b-warn'}">
                          ${blk === runs.length ? `Blocked ${blk}/${runs.length}` : `Supported ${sup}/${runs.length}`}
                        </span>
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
              <h2>Evidence &amp; Provenance Inspector</h2>
              <p>Immutable snapshot binding for <span class="mono">${esc(selectedObs.evidence_id)}</span></p>
            </div>
            <span class="badge ${stateBadgeClass(selectedObs.lifecycleState)}">${esc(selectedObs.lifecycleState)}</span>
          </div>
          <div class="inspector-kv">
            <div class="inspector-k">Condition</div>
            <div class="inspector-v mono">${esc(selectedObs.prompt_id)} · ${esc(selectedObs.engine)} · run #${selectedObs.run_idx}</div>
            <div class="inspector-k">Coverage Guard</div>
            <div class="inspector-v"><span class="badge ${stateBadgeClass(selectedObs.coverageState)}">${esc(selectedObs.coverageState)}</span> ${selectedObs.blocked_reason ? esc(selectedObs.blocked_reason) : ''}</div>
            <div class="inspector-k">Tri-Label State</div>
            <div class="inspector-v">Presence: <strong>${esc(selectedObs.presence)}</strong> · Support: <strong>${esc(selectedObs.claimSupport)}</strong>${selectedObs.ghostCitation ? ' · <span class="badge b-warn">GhostCitation</span>' : ''}</div>
            <div class="inspector-k">Pinned Page SHA</div>
            <div class="inspector-v mono">${esc(selectedObs.page_version_sha)} ${selectedObs.current_page_version_sha && selectedObs.current_page_version_sha !== selectedObs.page_version_sha ? `→ current <strong>${esc(selectedObs.current_page_version_sha)}</strong> (STALE)` : '(matches current)'}</div>
            <div class="inspector-k">Claim Hash</div>
            <div class="inspector-v mono">${esc(selectedObs.claim_hash.slice(0, 24))}…</div>
            <div class="inspector-k">Snapshot SHA-256</div>
            <div class="inspector-v mono">${esc(selectedObs.evidence_snapshot_sha256.slice(0, 24))}…</div>
            <div class="inspector-k">Expected Claim</div>
            <div class="inspector-v">${esc(selectedObs.expected_claim)}</div>
            <div class="inspector-k">Observed Answer</div>
            <div class="inspector-v">${selectedObs.answer_excerpt ? `<div class="blockquote">${esc(selectedObs.answer_excerpt)}</div>` : '<span style="color:var(--ink-faint)">No answer returned (blocked/empty)</span>'}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>Human Revision Queue (${geo.revisionQueue.length} items)</h2>
              <p>Contradicted, Stale, GhostCited, and Blocked runs queued for review — never auto-mutated.</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:240px;overflow-y:auto;">
            <table>
              <thead>
                <tr><th>ID</th><th>State</th><th>Reason</th></tr>
              </thead>
              <tbody>
                ${geo.revisionQueue
                  .slice(0, 12)
                  .map(
                    (q) => `<tr class="clickable${q.evidence_id === selectedObs.evidence_id ? ' selected' : ''}" data-ev="${esc(q.evidence_id)}">
                      <td class="mono">${esc(q.prompt_id)}/R${q.run_idx}<br><span style="color:var(--ink-faint)">${esc(q.engine)}</span></td>
                      <td><span class="badge ${stateBadgeClass(q.lifecycleState)}">${esc(q.lifecycleState)}</span></td>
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

    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>RFC 9309 Crawler Policy Audit (Search vs Training vs User-Triggered)</h2>
          <p>Evaluated across <code>/en/docs/rate-limits/</code> and <code>/enterprise/sla-pricing/</code> · Policy smoke check only (not IP-verified bot proof).</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Crawler UA</th><th>Category</th><th>Target Path</th><th>Coverage State</th><th>Matched Rule</th></tr>
          </thead>
          <tbody>
            ${geo.crawlerAudit
              .map(
                (c) => `<tr>
                  <td class="mono" style="font-weight:700">${esc(c.userAgent)}</td>
                  <td><span class="badge b-info">${esc(c.category)}</span></td>
                  <td class="mono">${esc(c.path)}</td>
                  <td><span class="badge ${c.allowed ? 'b-pass' : 'b-blocked'}">${c.allowed ? 'Allowed (Checked)' : 'Disallowed (Excluded)'}</span></td>
                  <td class="mono">${esc(c.matchedRule)}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderLedgerTab(data: DemoDatasetBundle, state: AppState): string {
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
        <div class="kpi-label">Deduplicated Web Queries</div>
        <div class="kpi-value">${ledger.totalQueries}</div>
        <div class="kpi-sub">${ledger.totalImpressions.toLocaleString()} imp · ${ledger.totalClicks.toLocaleString()} clicks (12 wks)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Sprint &amp; Low-CTR Flags</div>
        <div class="kpi-value">${ledger.flagCounts.sprint} / ${ledger.flagCounts['low-ctr']}</div>
        <div class="kpi-sub">${ledger.flagCounts.sprint} sprint (pos 8-20) · ${ledger.flagCounts['low-ctr']} below half bucket median</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Cannibalization &amp; Content Gaps</div>
        <div class="kpi-value">${ledger.flagCounts.cannibalization} / ${ledger.flagCounts.gap}</div>
        <div class="kpi-sub">${ledger.flagCounts.linkOpp} internal link opps · Useful Page Rate: ${pct(ledger.usefulPageRate.rate)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Segregated GenAI Aggregate</div>
        <div class="kpi-value">${ledger.genAiSummary.totalImpressions.toLocaleString()}</div>
        <div class="kpi-sub">${ledger.genAiSummary.totalClicks} clicks · Position: <strong>N/A (Omitted by API)</strong></div>
      </div>
    </div>

    <div class="notice info">
      <strong>Dec 2026 GSC GenAI API Boundary:</strong> ${esc(ledger.genAiSummary.apiLimitsNotice)}
      GenAI surfaces stay strictly isolated from Web rank-bucket CTR math.
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Site-Calibrated Rank-Bucket CTR &amp; Query Ledger (${sorted.length} shown)</h2>
            <p>Click any query row to inspect its 12-week trend, cannibalization split, and 3-Question Answerability Gate.</p>
          </div>
        </div>
        <div class="svg-box" style="margin-bottom:12px;">${renderCtrBaselineChart(ledger.bucketBaselines)}</div>
        <div class="filters">
          <select id="f-ledger-flag" aria-label="Filter by opportunity flag">
            <option value="all"${state.ledgerFlag === 'all' ? ' selected' : ''}>All Opportunities (${ledger.matches.length})</option>
            <option value="sprint"${state.ledgerFlag === 'sprint' ? ' selected' : ''}>Sprint pos 8-20 (${ledger.flagCounts.sprint})</option>
            <option value="low-ctr"${state.ledgerFlag === 'low-ctr' ? ' selected' : ''}>Low-CTR (${ledger.flagCounts['low-ctr']})</option>
            <option value="cannibalization"${state.ledgerFlag === 'cannibalization' ? ' selected' : ''}>Cannibalization (${ledger.flagCounts.cannibalization})</option>
            <option value="declining"${state.ledgerFlag === 'declining' ? ' selected' : ''}>Declining (${ledger.flagCounts.declining})</option>
            <option value="new"${state.ledgerFlag === 'new' ? ' selected' : ''}>New (${ledger.flagCounts.new})</option>
            <option value="gap"${state.ledgerFlag === 'gap' ? ' selected' : ''}>Content Gaps (${ledger.flagCounts.gap})</option>
            <option value="linkOpp"${state.ledgerFlag === 'linkOpp' ? ' selected' : ''}>Link Opps (${ledger.flagCounts.linkOpp})</option>
          </select>
          <select id="f-ledger-locale" aria-label="Filter by locale">
            <option value="all"${state.ledgerLocale === 'all' ? ' selected' : ''}>All Locales</option>
            <option value="en"${state.ledgerLocale === 'en' ? ' selected' : ''}>en</option>
            <option value="zh-CN"${state.ledgerLocale === 'zh-CN' ? ' selected' : ''}>zh-CN</option>
          </select>
          <input id="f-ledger-search" type="search" placeholder="Filter query or URL..." value="${esc(state.ledgerSearch)}" aria-label="Search ledger queries">
        </div>
        <div class="table-wrap" style="max-height:420px;overflow-y:auto;">
          <table>
            <thead>
              <tr><th>Query</th><th>Loc</th><th class="num">Imp</th><th class="num">CTR</th><th class="num">Pos</th><th>Flags</th><th>Owning Page</th></tr>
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
                    <td>${m.gap ? '<span class="badge b-fail">GAP</span> ' : ''}${m.flags.map((f) => `<span class="badge ${stateBadgeClass(f)}">${esc(f)}</span>`).join(' ') || '<span class="badge b-pass">healthy</span>'}</td>
                    <td class="mono">${m.primary ? esc(m.primary.url) : '<span style="color:var(--fail)">No answerable page</span>'}</td>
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
              <h2>Query &amp; 3-Question Answerability Gate</h2>
              <p><span class="mono">${esc(selectedMatch.intent)}</span> · ${esc(selectedMatch.locale)}</p>
            </div>
            <span class="badge ${selectedMatch.answerabilityGate.gatePassed ? 'b-pass' : 'b-warn'}">${esc(selectedMatch.answerabilityGate.proposedAction)}</span>
          </div>
          <div style="font-weight:700;font-size:14px;margin-bottom:6px;">${esc(selectedMatch.keyword)}</div>
          <div class="svg-box" style="margin-bottom:10px;">${renderSparkline(selectedMatch.weekly)}</div>
          <div class="inspector-kv">
            <div class="inspector-k">Q1 Demand</div>
            <div class="inspector-v"><span class="badge ${selectedMatch.answerabilityGate.q1_demandEvidence.passed ? 'b-pass' : 'b-fail'}">${selectedMatch.answerabilityGate.q1_demandEvidence.passed ? 'PASS' : 'FAIL'}</span> ${esc(selectedMatch.answerabilityGate.q1_demandEvidence.detail)}</div>
            <div class="inspector-k">Q2 Existing Doc</div>
            <div class="inspector-v"><span class="badge ${selectedMatch.answerabilityGate.q2_existingCoverage.passed ? 'b-pass' : 'b-info'}">${selectedMatch.answerabilityGate.q2_existingCoverage.passed ? 'NEW GAP' : 'COVERED'}</span> ${esc(selectedMatch.answerabilityGate.q2_existingCoverage.detail)}</div>
            <div class="inspector-k">Q3 Owner &amp; Exit</div>
            <div class="inspector-v"><span class="badge ${selectedMatch.answerabilityGate.q3_ownershipAndExit.passed ? 'b-pass' : 'b-fail'}">${selectedMatch.answerabilityGate.q3_ownershipAndExit.passed ? 'PASS' : 'BLOCKED'}</span> ${esc(selectedMatch.answerabilityGate.q3_ownershipAndExit.detail)}</div>
            <div class="inspector-k">Observed URLs</div>
            <div class="inspector-v">${selectedMatch.pages.map((p) => `<div class="mono">${esc(p.page)} (${p.impressions} imp, pos ${p.position.toFixed(1)})</div>`).join('')}</div>
            <div class="inspector-k">Internal Links</div>
            <div class="inspector-v">${selectedMatch.linkOpportunities.length ? selectedMatch.linkOpportunities.map((u) => `<span class="mono">${esc(u)}</span>`).join(', ') : '<span style="color:var(--ink-faint)">No missing internal link candidates</span>'}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>Segregated GenAI &amp; Bing AI Surfaces</h2>
              <p>Aggregate clicks &amp; impressions without fabricated rank positions.</p>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Surface</th><th>Loc</th><th class="num">Imp</th><th class="num">Clicks</th><th class="num">Pos</th><th>Sample / Note</th></tr></thead>
              <tbody>
                ${ledger.genAiSummary.rows
                  .map(
                    (g) => `<tr>
                      <td class="mono" style="font-weight:700">${esc(g.surface)}</td>
                      <td class="mono">${esc(g.locale)}</td>
                      <td class="num">${g.impressions.toLocaleString()}</td>
                      <td class="num">${g.clicks}</td>
                      <td class="num"><span class="badge b-blocked">N/A</span></td>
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
  const c = data.contractReport;
  const mig = data.migrationReport;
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
        <div class="kpi-label">Built Bilingual Pages Audited</div>
        <div class="kpi-value">${c.checkedPages}</div>
        <div class="kpi-sub">${c.indexablePages} indexable · ${c.noindexPages} noindex (${c.sitemapUrls} sitemap URLs)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Page Contract Gate</div>
        <div class="kpi-value">${c.passCount} Pass / <span style="color:var(--fail)">${c.failCount} Fail</span></div>
        <div class="kpi-sub">${c.checkedPages - c.passCount - c.failCount} Excluded · ${c.errors.length} contract error(s) caught pre-deploy</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Title Width &amp; OG Asset Gate</div>
        <div class="kpi-value">&le; ${c.titleBudget} cols</div>
        <div class="kpi-sub">CJK=2, ASCII=1 · OG image byte-size verified (1200×630)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">301 Migration Coverage</div>
        <div class="kpi-value">${pct(mig.mappingCoverage)}</div>
        <div class="kpi-sub">${mig.testedActions}/${mig.totalOldUrls} clean · ${mig.chains.length} chain · ${mig.canonicalConflicts.length} canonical conflict</div>
      </div>
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Static Build Page Contract Matrix (${filteredPages.length} pages)</h2>
            <p>Origin: <span class="mono">${esc(c.origin)}</span> · Click any route to inspect contract details.</p>
          </div>
        </div>
        <div class="filters">
          <select id="f-contract-locale" aria-label="Filter pages by locale">
            <option value="all"${state.contractLocale === 'all' ? ' selected' : ''}>All Locales (${c.checkedPages})</option>
            <option value="zh-CN"${state.contractLocale === 'zh-CN' ? ' selected' : ''}>zh-CN (24)</option>
            <option value="en"${state.contractLocale === 'en' ? ' selected' : ''}>en (24)</option>
          </select>
          <select id="f-contract-status" aria-label="Filter pages by audit status">
            <option value="all"${state.contractStatus === 'all' ? ' selected' : ''}>All Statuses</option>
            <option value="Fail"${state.contractStatus === 'Fail' ? ' selected' : ''}>Fail (${c.failCount})</option>
            <option value="Pass"${state.contractStatus === 'Pass' ? ' selected' : ''}>Pass (${c.passCount})</option>
            <option value="Excluded"${state.contractStatus === 'Excluded' ? ' selected' : ''}>Excluded / Noindex</option>
          </select>
        </div>
        <div class="table-wrap" style="max-height:390px;overflow-y:auto;">
          <table>
            <thead>
              <tr><th>Route</th><th>Status</th><th class="num">Title Cols</th><th>Hreflang</th><th>SSR Chars</th><th>Issues</th></tr>
            </thead>
            <tbody>
              ${filteredPages
                .map(
                  (p) => `<tr class="clickable${p.route === selectedPage.route ? ' selected' : ''}" data-route="${esc(p.route)}">
                    <td class="mono" style="font-weight:600">${esc(p.route)}</td>
                    <td><span class="badge ${stateBadgeClass(p.status)}">${esc(p.status)}</span></td>
                    <td class="num"><span class="${p.titleWithinBudget ? '' : 'badge b-fail'}">${p.titleWidth}/${c.titleBudget}</span></td>
                    <td><span class="badge ${p.hreflangSymmetric ? 'b-pass' : 'b-fail'}">${p.hreflangSymmetric ? 'Symmetric' : 'Asymmetric'}</span></td>
                    <td class="num"><span class="${p.ssrReadable || p.noindex ? '' : 'badge b-fail'}">${p.ssrBodyChars}</span></td>
                    <td>${p.issues.length ? p.issues.map((i) => `<span class="badge b-fail">${esc(i.code)}</span>`).join(' ') : '<span style="color:var(--ink-faint)">Clean</span>'}</td>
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
              <h2>Route Contract Inspector</h2>
              <p class="mono">${esc(selectedPage.route)}</p>
            </div>
            <span class="badge ${stateBadgeClass(selectedPage.status)}">${esc(selectedPage.status)}</span>
          </div>
          <div class="inspector-kv">
            <div class="inspector-k">Title (${selectedPage.titleWidth} cols)</div>
            <div class="inspector-v">${esc(selectedPage.title)}</div>
            <div class="inspector-k">Canonical</div>
            <div class="inspector-v mono">${esc(selectedPage.canonical)} (${selectedPage.canonicalValid ? 'valid' : 'INVALID'})</div>
            <div class="inspector-k">Sitemap / Robots</div>
            <div class="inspector-v">inSitemap=${String(selectedPage.inSitemap)} · noindex=${String(selectedPage.noindex)}</div>
            <div class="inspector-k">JSON-LD &amp; H1</div>
            <div class="inspector-v">${selectedPage.jsonLdTypes.join(', ') || 'None'} · h1Count=${selectedPage.h1Count}</div>
            <div class="inspector-k">OG Image Bytes</div>
            <div class="inspector-v mono">${selectedPage.ogImageDims ? `${selectedPage.ogImageDims.width}×${selectedPage.ogImageDims.height} verified` : 'N/A'}</div>
            <div class="inspector-k">Issues</div>
            <div class="inspector-v">${selectedPage.issues.length ? selectedPage.issues.map((i) => `<div style="color:var(--fail);margin-bottom:4px;"><strong>${esc(i.code)}:</strong> ${esc(i.message)}</div>`).join('') : '<span style="color:var(--pass)">All pre-deploy Page Contract invariants pass.</span>'}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>301/308 Migration Replay &amp; Chain Auditor</h2>
              <p>${mig.passedActions}/${mig.totalOldUrls} clean 1-hop mappings · Catches chains, cycles &amp; canonical drift.</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:260px;overflow-y:auto;">
            <table>
              <thead><tr><th>Old URL</th><th>New URL / Action</th><th class="num">Hops</th><th>Status</th><th>Audit Notes</th></tr></thead>
              <tbody>
                ${mig.rows
                  .map(
                    (r) => `<tr>
                      <td class="mono">${esc(r.old_url)}</td>
                      <td class="mono">${esc(r.new_url || r.action)}</td>
                      <td class="num">${r.hops}</td>
                      <td><span class="badge ${stateBadgeClass(r.status)}">${esc(r.status)}</span></td>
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
  `;
}

function renderExperimentsTab(data: DemoDatasetBundle, state: AppState): string {
  const exp = data.experiments[state.selectedExpIdx] ?? data.experiments[0]!;
  const triage = data.triagePacket;

  return `
    <div class="filters" style="margin-bottom:14px;">
      ${data.experiments
        .map(
          (e, idx) => `<button type="button" class="btn${idx === state.selectedExpIdx ? ' active' : ''}" data-exp="${idx}">${esc(e.experimentId)}: ${esc(e.verdict)}</button>`,
        )
        .join('')}
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">SRM Chi-Square Gate (<span style="text-transform:none">&alpha;=${exp.srm.alpha}</span>)</div>
        <div class="kpi-value" style="color:${exp.srm.passed ? 'var(--pass)' : 'var(--fail)'}">${exp.srm.passed ? 'PASSED' : 'BLOCKED'}</div>
        <div class="kpi-sub">Split ${(exp.srm.observedRatio * 100).toFixed(1)}% vs 50.0% · &chi;&sup2;=${exp.srm.chiSquare.toFixed(2)}, p=${exp.srm.pValue < 0.001 ? exp.srm.pValue.toExponential(2) : exp.srm.pValue.toFixed(3)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Staggered Crawl &amp; Index Lag</div>
        <div class="kpi-value">${exp.timelineCheck.postIndexDays.toFixed(0)}d <span style="font-size:14px;color:var(--ink-muted)">post-index</span></div>
        <div class="kpi-sub">Crawl +${exp.timelineCheck.crawlLagDays.toFixed(0)}d · Index +${exp.timelineCheck.indexLagDays.toFixed(0)}d · Min ${exp.timelineCheck.minPostIndexDays}d</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">CUPED Uplift &amp; Variance</div>
        <div class="kpi-value">${exp.upliftBlocked || !exp.cupedMetrics ? '<span style="color:var(--fail)">REFUSED</span>' : `+${exp.cupedMetrics.adjustedUpliftPct.toFixed(2)}%`}</div>
        <div class="kpi-sub">${exp.upliftBlocked || !exp.cupedMetrics ? 'Blocked by pre-analysis SRM/version gate' : `Variance -${exp.cupedMetrics.varianceReductionPct.toFixed(1)}% · 95% CI [+${exp.cupedMetrics.ci95LowPct.toFixed(1)}%, +${exp.cupedMetrics.ci95HighPct.toFixed(1)}%]`}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Bounded Protocol Verdict</div>
        <div class="kpi-value"><span class="badge ${stateBadgeClass(exp.verdict)}" style="font-size:15px;padding:4px 10px;">${esc(exp.verdict)}</span></div>
        <div class="kpi-sub">Owner: ${esc(exp.owner)} · Freeze SHA ${esc(exp.protocolHash.slice(0, 10))}</div>
      </div>
    </div>

    <div class="notice ${exp.upliftBlocked ? 'danger' : 'pass'}">
      <strong>${esc(exp.experimentId)} (${esc(exp.title)}):</strong> ${esc(exp.verdictReason)}
      ${exp.contamination.warning ? `<div style="margin-top:4px;"><strong>Contamination Log:</strong> ${esc(exp.contamination.warning)}</div>` : ''}
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Frozen 4-Timestamp Timeline &amp; Daily Trajectory</h2>
            <p>deployed_at (${esc(exp.timestamps.deployed_at.slice(0, 10))}) &rarr; crawled_at (${esc(exp.timestamps.crawled_at.slice(0, 10))}) &rarr; indexed_at (${esc(exp.timestamps.indexed_at.slice(0, 10))}) &rarr; observed_at (${esc(exp.timestamps.observed_at.slice(0, 10))})</p>
          </div>
        </div>
        <div class="svg-box">${renderExperimentTimelineChart(exp)}</div>
        <div class="table-wrap" style="margin-top:12px;">
          <table>
            <thead><tr><th>Integrity Check</th><th>Status</th><th>Detail</th></tr></thead>
            <tbody>
              <tr>
                <td>Frozen Spec SHA-256</td>
                <td><span class="badge ${exp.freezeVerified ? 'b-pass' : 'b-fail'}">${exp.freezeVerified ? 'VERIFIED' : 'TAMPERED'}</span></td>
                <td class="mono">${esc(exp.protocolHash)}</td>
              </tr>
              <tr>
                <td>Version Rollout Match</td>
                <td><span class="badge ${exp.versionCheck.passed ? 'b-pass' : 'b-fail'}">${pct(exp.versionCheck.consistencyRate)}</span></td>
                <td>Minimum required ${pct(exp.versionCheck.minRequired)} across treatment/control units.</td>
              </tr>
              ${exp.guardrails
                .map(
                  (g) => `<tr>
                    <td>Guardrail: <span class="mono">${esc(g.metric)}</span></td>
                    <td><span class="badge ${g.passed ? 'b-pass' : 'b-fail'}">${g.deltaPct >= 0 ? '+' : ''}${g.deltaPct.toFixed(2)}%</span></td>
                    <td>Max allowed degradation +${g.maxDegradationPct}% (T=${g.treatmentMean.toFixed(2)} vs C=${g.controlMean.toFixed(2)})</td>
                  </tr>`,
                )
                .join('')}
              ${exp.contamination.events
                .map(
                  (ev) => `<tr>
                    <td>Contamination: <span class="mono">${esc(ev.type)}</span></td>
                    <td><span class="badge b-warn">${ev.affectedSharePct}% slice</span></td>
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
              <h2>Traffic Incident Triage (${esc(triage.incidentId)})</h2>
              <p>Strict 6-layer causation order preserving "checked_unchanged" negative evidence.</p>
            </div>
            <span class="badge b-info">${triage.negativeEvidenceCount} negative evidence</span>
          </div>
          <div style="font-size:12.5px;margin-bottom:10px;"><strong>Primary Finding:</strong> ${esc(triage.primaryHypothesis)}</div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Layer</th><th>Status</th><th>Evidence</th></tr></thead>
              <tbody>
                ${triage.steps
                  .map(
                    (s) => `<tr>
                      <td style="font-weight:600">${esc(s.label)}</td>
                      <td><span class="badge ${stateBadgeClass(s.status)}">${esc(s.status)}</span></td>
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
              <h2>Idempotent Indexing &amp; Submission Queue</h2>
              <p>Retry Rate: ${pct(triage.indexingQueueSummary.retryRate)} · Dead-letter Rate: ${pct(triage.indexingQueueSummary.deadLetterRate)} (acknowledged &ne; indexed)</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:210px;overflow-y:auto;">
            <table>
              <thead><tr><th>URL</th><th>State</th><th>Error Class</th><th>Evidence</th></tr></thead>
              <tbody>
                ${triage.indexingQueueSummary.items
                  .map(
                    (item) => `<tr>
                      <td class="mono">${esc(item.url.replace(/^https?:\/\/[^/]+/u, ''))}</td>
                      <td><span class="badge ${stateBadgeClass(item.state)}">${esc(item.state)}</span></td>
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

function mount(): void {
  const data = loadEmbeddedData();
  const root = document.getElementById('app');
  if (!root) return;

  const state: AppState = {
    tab: initialTab(),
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
    document.documentElement.setAttribute('data-theme', state.theme);
    const tabs: { id: TabId; num: string; label: string }[] = [
      { id: 'geo', num: '1', label: 'GEO Evidence & Audit Guard' },
      { id: 'ledger', num: '2', label: 'GSC & GenAI Ledger' },
      { id: 'contract', num: '3', label: 'Page Contract & 301 Migration' },
      { id: 'experiments', num: '4', label: 'Experiments, SRM & Triage' },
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
            <h1>
              seo-geo-ledger
              <span class="pill pill-guard">NO 0–100 SCORE</span>
            </h1>
            <p>Evidence-first SEO &amp; GEO engineering ledger · synthetic verifiable demo (<span class="mono">${esc(data.domain)}</span>)</p>
          </div>
          <div class="topbar-meta">
            <span class="pill">Seed = ${data.seed}</span>
            <span class="pill">${data.contractReport.checkedPages} pages · ${data.ledgerReport.totalQueries} queries · ${data.geoReport.totalRuns} GEO runs</span>
            <button type="button" class="btn" id="theme-toggle">${state.theme === 'light' ? 'Dark Mode' : 'Light Mode'}</button>
          </div>
        </header>

        <nav class="tabs" aria-label="Dashboard sections">
          ${tabs
            .map(
              (t) => `<button type="button" class="tab-btn${state.tab === t.id ? ' active' : ''}" data-tab="${t.id}"><span class="tab-num">${t.num}</span>${esc(t.label)}</button>`,
            )
            .join('')}
        </nav>

        <main>${body}</main>
      </div>
    `;

    bindEvents(render, state);
  };

  render();
}

function bindEvents(render: () => void, state: AppState): void {
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    render();
  });

  for (const btn of document.querySelectorAll<HTMLElement>('[data-tab]')) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.tab as TabId;
      state.tab = next;
      syncTabUrl(next);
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
