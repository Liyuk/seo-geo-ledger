import { buildSiteAuditIssues } from '../audit/site-audit-issues.ts';
import {
  applyBotLogsToBundle,
  applyGscCsvToBundle,
  applyLlmsTxtToBundle,
  applyRobotsTxtToBundle,
  createSampleGscCsv,
  detectLocalImportKind,
  runLocalHtmlAudit,
  runLocalSitemapAudit,
  type LocalImportSummary,
  type SingleHtmlAuditResult,
  type SitemapXmlAuditResult,
} from '../shared/browser-import.ts';
import type {
  BotAccessLogRow,
  DemoDatasetBundle,
  GeoObservationRecord,
  KeywordMatchResult,
  PageContractRecord,
  SiteAuditIssueGroup,
} from '../shared/types.ts';
import {
  renderCtrBaselineChart,
  renderExperimentTimelineChart,
  renderGeoEngineChart,
  renderGscPerformanceChart,
  renderSparkline,
} from './charts.ts';
import {
  getDict,
  translateState,
  translateTriageLayer,
  type UiLang,
} from './i18n.ts';

type TabId = 'audit' | 'performance' | 'ai-crawlers' | 'experiments' | 'why-not-ai';

interface AppState {
  tab: TabId;
  lang: UiLang;
  theme: 'light' | 'dark';
  issueSeverity: 'all' | 'error' | 'warning' | 'notice';
  expandedIssueId: string | null;
  copiedIssueId: string | null;
  pasteInput: string;
  pasteError: string | null;
  pastedHtmlResult: SingleHtmlAuditResult | null;
  pastedSitemapResult: SitemapXmlAuditResult | null;
  contractLocale: string;
  contractStatus: string;
  selectedRoute: string | null;
  ledgerFlag: string;
  ledgerLocale: string;
  ledgerSearch: string;
  selectedKeyword: string | null;
  geoEngine: string;
  geoState: string;
  geoQuery: string;
  selectedEvidenceId: string | null;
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
      'notice',
    ].includes(state)
  ) {
    return state === 'notice' ? 'b-info' : 'b-pass';
  }
  if (state === 'Retrieved') {
    return 'b-retrieved';
  }
  if (
    [
      'error',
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
      'warning',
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
  if (raw === 'audit' || raw === 'contract') return 'audit';
  if (raw === 'performance' || raw === 'ledger') return 'performance';
  if (raw === 'ai-crawlers' || raw === 'geo') return 'ai-crawlers';
  if (raw === 'experiments') return 'experiments';
  if (raw === 'why-not-ai') return 'why-not-ai';
  return 'audit';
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

function getIssuesList(data: DemoDatasetBundle): SiteAuditIssueGroup[] {
  if (data.siteAuditIssues && data.siteAuditIssues.length > 0) {
    return data.siteAuditIssues;
  }
  return buildSiteAuditIssues({
    contractReport: data.contractReport,
    migrationReport: data.migrationReport,
  });
}

function renderSiteAuditView(data: DemoDatasetBundle, state: AppState): string {
  const lang = state.lang;
  const t = getDict(lang).siteAudit;
  const c = data.contractReport;
  const mig = data.migrationReport;
  const llms = c.llmsTxtReport;
  const allIssues = getIssuesList(data);

  const errorIssues = allIssues.filter((i) => i.severity === 'error');
  const warningIssues = allIssues.filter((i) => i.severity === 'warning');
  const noticeIssues = allIssues.filter((i) => i.severity === 'notice');

  const errorAffectedTotal = errorIssues.reduce((s, i) => s + i.affectedUrls.length, 0);
  const warningAffectedTotal = warningIssues.reduce((s, i) => s + i.affectedUrls.length, 0);

  const visibleIssues =
    state.issueSeverity === 'all'
      ? allIssues
      : allIssues.filter((i) => i.severity === state.issueSeverity);

  const expandedId = state.expandedIssueId ?? visibleIssues[0]?.id ?? null;

  const symmetricPairs = Math.floor(
    c.pages.filter((p) => !p.noindex && p.hreflangSymmetric).length / 2,
  );
  const totalPairs = Math.floor(c.pages.filter((p) => !p.noindex).length / 2);
  const asymmetricPairs = Math.max(0, totalPairs - symmetricPairs);
  const syncOk = c.robotsTxtPresent && c.robotsSitemapValid && c.sitemapUrls > 0;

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

  const realCount = data.realSnapshotMeta?.realUrlCount ?? Math.max(0, c.checkedPages - 4);
  const fixtureCount = data.realSnapshotMeta?.fixtureCount ?? 3;

  return `
    <div class="kpi-grid-6">
      <div class="kpi-card kpi-info">
        <div class="kpi-label">${esc(t.kpiCrawled)}</div>
        <div class="kpi-value">${c.checkedPages}</div>
        <div class="kpi-sub">${esc(t.kpiCrawledSub(realCount, fixtureCount))}</div>
      </div>
      <div class="kpi-card kpi-error">
        <div class="kpi-label">${esc(t.kpiErrors)}</div>
        <div class="kpi-value" style="color:var(--fail)">${errorAffectedTotal}</div>
        <div class="kpi-sub">${esc(t.kpiErrorsSub(errorIssues.length, errorAffectedTotal))}</div>
      </div>
      <div class="kpi-card kpi-warn">
        <div class="kpi-label">${esc(t.kpiWarnings)}</div>
        <div class="kpi-value" style="color:var(--warn)">${warningAffectedTotal}</div>
        <div class="kpi-sub">${esc(t.kpiWarningsSub(warningIssues.length, warningAffectedTotal))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiNotices)}</div>
        <div class="kpi-value">${noticeIssues.length}</div>
        <div class="kpi-sub">${esc(t.kpiNoticesSub(noticeIssues.length))}</div>
      </div>
      <div class="kpi-card ${asymmetricPairs > 0 ? 'kpi-error' : 'kpi-pass'}">
        <div class="kpi-label">${esc(t.kpiHreflang)}</div>
        <div class="kpi-value">${symmetricPairs}/${totalPairs}</div>
        <div class="kpi-sub">${esc(t.kpiHreflangSub(symmetricPairs, asymmetricPairs))}</div>
      </div>
      <div class="kpi-card ${syncOk ? 'kpi-pass' : 'kpi-error'}">
        <div class="kpi-label">${esc(t.kpiSync)}</div>
        <div class="kpi-value" style="font-size:18px;padding-top:3px;color:${syncOk ? 'var(--pass)' : 'var(--fail)'}">${esc(syncOk ? t.syncedLabel : t.mismatchLabel)}</div>
        <div class="kpi-sub">${esc(t.kpiSyncSub(c.sitemapUrls))}</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>${esc(t.issuesTitle)}</h2>
          <p>${esc(t.issuesSub)}</p>
        </div>
        <div class="filter-tabs" style="margin-bottom:0;">
          <button type="button" class="filter-tab${state.issueSeverity === 'all' ? ' active' : ''}" data-isev="all">${esc(t.filterAll(allIssues.length))}</button>
          <button type="button" class="filter-tab${state.issueSeverity === 'error' ? ' active' : ''}" data-isev="error">${esc(t.filterErrors(errorIssues.length))}</button>
          <button type="button" class="filter-tab${state.issueSeverity === 'warning' ? ' active' : ''}" data-isev="warning">${esc(t.filterWarnings(warningIssues.length))}</button>
          <button type="button" class="filter-tab${state.issueSeverity === 'notice' ? ' active' : ''}" data-isev="notice">${esc(t.filterNotices(noticeIssues.length))}</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${esc(t.colSeverity)}</th>
              <th>${esc(t.colIssue)}</th>
              <th class="num">${esc(t.colAffected)}</th>
              <th class="num">${esc(t.colPctCrawled)}</th>
              <th>${esc(t.colAction)}</th>
            </tr>
          </thead>
          <tbody>
            ${visibleIssues
              .map((issue) => {
                const isExpanded = issue.id === expandedId;
                const sevLabel =
                  issue.severity === 'error'
                    ? t.sevError
                    : issue.severity === 'warning'
                      ? t.sevWarning
                      : t.sevNotice;
                const title = lang === 'zh' ? issue.titleZh : issue.titleEn;
                const desc = lang === 'zh' ? issue.descZh : issue.descEn;
                const fixNote = lang === 'zh' ? issue.fixNoteZh : issue.fixNoteEn;

                return `
                  <tr class="clickable${isExpanded ? ' selected' : ''}" data-issue="${esc(issue.id)}">
                    <td><span class="badge ${stateBadgeClass(issue.severity)}">${esc(sevLabel)}</span></td>
                    <td>
                      <div style="font-weight:700;color:var(--ink)">${esc(title)}</div>
                      <div style="color:var(--ink-muted);margin-top:2px;">${esc(desc)}</div>
                    </td>
                    <td class="num" style="font-weight:700">${issue.affectedUrls.length}</td>
                    <td class="num">${issue.pctOfCrawled.toFixed(1)}%</td>
                    <td>
                      <button type="button" class="btn btn-sm" data-issue="${esc(issue.id)}">${esc(isExpanded ? t.hideFix : t.inspectFix)}</button>
                    </td>
                  </tr>
                  ${
                    isExpanded
                      ? `<tr class="issue-drilldown">
                          <td colspan="5">
                            <div class="drilldown-grid">
                              <div>
                                <div style="font-weight:700;font-size:12px;margin-bottom:6px;">${esc(t.affectedUrlsHeading)} (${issue.affectedUrls.length})</div>
                                <ul class="url-list">
                                  ${issue.affectedUrls
                                    .slice(0, 8)
                                    .map(
                                      (u) => `<li>
                                        <span class="mono" style="font-weight:700">${esc(u.route)}</span>
                                        ${u.isFixture ? `<span class="badge b-warn" style="margin-left:6px;">Staging PR Fixture</span>` : ''}
                                        <div style="color:var(--ink-muted);margin-top:2px;">${esc(u.detail)}</div>
                                      </li>`,
                                    )
                                    .join('')}
                                </ul>
                              </div>
                              <div>
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                  <span style="font-weight:700;font-size:12px;">${esc(t.fixSnippetHeading)}</span>
                                  <button type="button" class="btn btn-sm" data-copy-fix="${esc(issue.id)}">${esc(state.copiedIssueId === issue.id ? t.copied : t.copyFix)}</button>
                                </div>
                                <div style="font-size:12px;color:var(--ink-muted);margin-top:4px;">${esc(fixNote)}</div>
                                <pre class="code-fix-box">${esc(issue.fixSnippet)}</pre>
                              </div>
                            </div>
                          </td>
                        </tr>`
                      : ''
                  }
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <section class="paste-auditor" id="local-dropzone" aria-label="${esc(t.pasteTitle)}">
      <div class="panel-head" style="margin-bottom:6px;">
        <div>
          <h2>${esc(t.pasteTitle)}</h2>
          <p>${esc(t.pasteSub)}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="btn btn-sm" id="btn-sample-html">${esc(t.sampleHtmlBtn)}</button>
          <button type="button" class="btn btn-sm" id="btn-sample-robots">${esc(t.sampleRobotsBtn)}</button>
          <button type="button" class="btn btn-sm" id="btn-sample-sitemap">${esc(t.sampleSitemapBtn)}</button>
        </div>
      </div>
      <textarea id="paste-audit-input" class="paste-textarea" placeholder="${esc(t.pastePlaceholder)}">${esc(state.pasteInput)}</textarea>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <button type="button" class="btn btn-primary" id="btn-audit-paste">${esc(t.auditPastedBtn)}</button>
          <label for="local-file-input" class="btn">${esc(t.uploadFilesBtn)}</label>
        </div>
        <span class="mono" style="font-size:11px;color:var(--ink-faint);">HTML · robots.txt · sitemap.xml · Queries.csv · llms.txt · .jsonl</span>
      </div>
      ${state.pasteError ? `<div class="import-error" role="alert" style="margin-top:10px;">${esc(state.pasteError)}</div>` : ''}
      ${
        state.pastedHtmlResult
          ? `<div class="panel" style="margin-top:12px;margin-bottom:0;background:var(--bg);">
              <div class="panel-head">
                <div>
                  <h2 style="font-size:14px;">${esc(t.htmlResultTitle(state.pastedHtmlResult.record.route))}</h2>
                  <p class="mono">title=${state.pastedHtmlResult.record.titleWidth}/60 cols · desc=${state.pastedHtmlResult.metaDescriptionLength} chars · h1=${state.pastedHtmlResult.record.h1Count} · words=${state.pastedHtmlResult.wordCount}</p>
                </div>
                <span class="badge ${stateBadgeClass(state.pastedHtmlResult.record.status)}">${esc(translateState(state.pastedHtmlResult.record.status, lang))}</span>
              </div>
              ${
                state.pastedHtmlResult.record.issues.length
                  ? `<ul class="url-list">
                      ${state.pastedHtmlResult.record.issues
                        .map(
                          (iss) => `<li><span class="badge ${stateBadgeClass(iss.severity)}">${esc(iss.code)}</span> <span style="margin-left:6px;">${esc(iss.message)}</span></li>`,
                        )
                        .join('')}
                    </ul>`
                  : `<div class="notice-bar pass" style="margin-bottom:0;">All checked HTML contract tags passed.</div>`
              }
              ${
                state.pastedHtmlResult.fixSnippets.length
                  ? `<div style="margin-top:10px;">
                      ${state.pastedHtmlResult.fixSnippets
                        .map(
                          (fx) => `<div style="margin-top:8px;">
                            <div style="font-weight:700;font-size:12px;">${esc(lang === 'zh' ? fx.labelZh : fx.labelEn)}</div>
                            <pre class="code-fix-box">${esc(fx.snippet)}</pre>
                          </div>`,
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }
      ${
        state.pastedSitemapResult
          ? `<div class="panel" style="margin-top:12px;margin-bottom:0;background:var(--bg);">
              <div class="panel-head">
                <div>
                  <h2 style="font-size:14px;">${esc(t.sitemapResultTitle)}</h2>
                  <p class="mono">origin=${esc(state.pastedSitemapResult.origin)} · total=${state.pastedSitemapResult.totalUrls} · valid=${state.pastedSitemapResult.validOriginUrls} · foreign=${state.pastedSitemapResult.foreignOriginUrls.length} · duplicates=${state.pastedSitemapResult.duplicateUrls.length}</p>
                </div>
                <span class="badge ${state.pastedSitemapResult.foreignOriginUrls.length + state.pastedSitemapResult.invalidUrls.length > 0 ? 'b-fail' : 'b-pass'}">${state.pastedSitemapResult.validOriginUrls}/${state.pastedSitemapResult.totalUrls} OK</span>
              </div>
            </div>`
          : ''
      }
    </section>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.crawledTableTitle(filteredPages.length))}</h2>
            <p>${esc(t.crawledTableSub(c.origin))}</p>
          </div>
        </div>
        <div class="filters">
          <select id="f-contract-locale" aria-label="${esc(t.allLocales(c.checkedPages))}">
            <option value="all"${state.contractLocale === 'all' ? ' selected' : ''}>${esc(t.allLocales(c.checkedPages))}</option>
            <option value="zh-CN"${state.contractLocale === 'zh-CN' ? ' selected' : ''}>zh-CN (${c.pages.filter((p) => p.locale === 'zh-CN').length})</option>
            <option value="en"${state.contractLocale === 'en' ? ' selected' : ''}>en (${c.pages.filter((p) => p.locale === 'en').length})</option>
          </select>
          <select id="f-contract-status" aria-label="${esc(t.allStatuses)}">
            <option value="all"${state.contractStatus === 'all' ? ' selected' : ''}>${esc(t.allStatuses)}</option>
            <option value="Fail"${state.contractStatus === 'Fail' ? ' selected' : ''}>${esc(t.statusFail(c.failCount))}</option>
            <option value="Pass"${state.contractStatus === 'Pass' ? ' selected' : ''}>${esc(t.statusPass(c.passCount))}</option>
          </select>
        </div>
        <div class="table-wrap" style="max-height:420px;overflow-y:auto;">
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
                    <td class="num">${p.ssrBodyChars}</td>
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
              <h2>${esc(t.migTitle)}</h2>
              <p>${esc(t.migSub(mig.passedActions, mig.totalOldUrls, mig.cycles.length, mig.chains.length))}</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:245px;overflow-y:auto;">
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

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(t.llmsTitle)}</h2>
              <p>${esc(t.llmsSummary(llms.validCount, llms.totalLinks, llms.deadLinkCount, llms.canonicalMismatchCount))}</p>
            </div>
            <span class="badge ${llms.deadLinkCount + llms.noindexLinkCount + llms.canonicalMismatchCount > 0 ? 'b-warn' : 'b-pass'}">${llms.validCount}/${llms.totalLinks}</span>
          </div>
          <div class="table-wrap" style="max-height:210px;overflow-y:auto;">
            <table>
              <thead>
                <tr><th>${esc(t.colLlmsUrl)}</th><th>${esc(t.colStatus)}</th><th>${esc(t.colLlmsDetail)}</th></tr>
              </thead>
              <tbody>
                ${llms.links
                  .map(
                    (l) => `<tr>
                      <td class="mono">${esc(l.url)}</td>
                      <td><span class="badge ${stateBadgeClass(l.status)}">${esc(translateState(l.status, lang))}</span></td>
                      <td>${esc(l.detail)}</td>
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

function renderSearchPerformanceView(data: DemoDatasetBundle, state: AppState): string {
  const lang = state.lang;
  const t = getDict(lang).performance;
  const ledger = data.ledgerReport;

  const avgCtr = ledger.totalImpressions > 0 ? ledger.totalClicks / ledger.totalImpressions : 0;
  const weightedPos =
    ledger.totalImpressions > 0
      ? ledger.matches.reduce((s, m) => s + m.position * m.impressions, 0) / ledger.totalImpressions
      : 0;

  const filtered = ledger.matches.filter((m) => {
    if (state.ledgerLocale !== 'all' && m.locale !== state.ledgerLocale) return false;
    if (state.ledgerFlag !== 'all') {
      if (state.ledgerFlag === 'gap') {
        if (!m.gap) return false;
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
      <div class="kpi-card kpi-info">
        <div class="kpi-label">${esc(t.kpiClicks)}</div>
        <div class="kpi-value" style="color:var(--primary)">${ledger.totalClicks.toLocaleString()}</div>
        <div class="kpi-sub">${esc(t.kpiClicksSub(ledger.totalQueries))}</div>
      </div>
      <div class="kpi-card" style="border-top:3px solid #7c3aed;">
        <div class="kpi-label">${esc(t.kpiImpressions)}</div>
        <div class="kpi-value" style="color:#7c3aed">${ledger.totalImpressions.toLocaleString()}</div>
        <div class="kpi-sub">${esc(t.kpiImpressionsSub)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiCtr)}</div>
        <div class="kpi-value">${pct(avgCtr)}</div>
        <div class="kpi-sub">${esc(t.kpiCtrSub(ledger.flagCounts['low-ctr']))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiPosition)}</div>
        <div class="kpi-value">${weightedPos.toFixed(1)}</div>
        <div class="kpi-sub">${esc(t.kpiPositionSub(ledger.flagCounts.sprint))}</div>
      </div>
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.trendTitle)}</h2>
            <p>${esc(t.trendSub)}</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <label for="local-file-input" class="btn btn-primary btn-sm">${esc(t.importCsvBtn)}</label>
            <button type="button" class="btn btn-sm" id="btn-download-sample-csv">${esc(t.downloadSampleBtn)}</button>
            <button type="button" class="btn btn-sm" id="btn-reset-sample">${esc(t.resetBtn)}</button>
          </div>
        </div>
        <div class="svg-box">${renderGscPerformanceChart(ledger.matches, lang)}</div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.ctrCurveTitle)}</h2>
            <p>${esc(t.ctrCurveSub)}</p>
          </div>
        </div>
        <div class="svg-box">${renderCtrBaselineChart(ledger.bucketBaselines, lang)}</div>
      </div>
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="filter-tabs" role="tablist" aria-label="Query opportunities">
          <button type="button" class="filter-tab${state.ledgerFlag === 'all' ? ' active' : ''}" data-lflag="all">${esc(t.tabAll(ledger.matches.length))}</button>
          <button type="button" class="filter-tab${state.ledgerFlag === 'sprint' ? ' active' : ''}" data-lflag="sprint">${esc(t.tabSprint(ledger.flagCounts.sprint))}</button>
          <button type="button" class="filter-tab${state.ledgerFlag === 'low-ctr' ? ' active' : ''}" data-lflag="low-ctr">${esc(t.tabLowCtr(ledger.flagCounts['low-ctr']))}</button>
          <button type="button" class="filter-tab${state.ledgerFlag === 'cannibalization' ? ' active' : ''}" data-lflag="cannibalization">${esc(t.tabCannibal(ledger.flagCounts.cannibalization))}</button>
          <button type="button" class="filter-tab${state.ledgerFlag === 'gap' ? ' active' : ''}" data-lflag="gap">${esc(t.tabGap(ledger.flagCounts.gap))}</button>
        </div>

        <div class="filters">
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
              <tr><th>${esc(t.colQuery)}</th><th>${esc(t.colLoc)}</th><th class="num">${esc(t.colClicks)}</th><th class="num">${esc(t.colImp)}</th><th class="num">${esc(t.colCtr)}</th><th class="num">${esc(t.colPos)}</th><th>${esc(t.colFlags)}</th><th>${esc(t.colOwningPage)}</th></tr>
            </thead>
            <tbody>
              ${sorted
                .slice(0, 60)
                .map(
                  (m) => `<tr class="clickable${m.keyword === selectedMatch.keyword ? ' selected' : ''}" data-kw="${esc(m.keyword)}">
                    <td style="font-weight:600">${esc(m.keyword)}</td>
                    <td class="mono" style="white-space:nowrap">${esc(m.locale)}</td>
                    <td class="num">${m.clicks}</td>
                    <td class="num">${m.impressions}</td>
                    <td class="num">${pct(m.ctr)}</td>
                    <td class="num">${m.position.toFixed(1)}</td>
                    <td>${m.gap ? `<span class="badge b-fail">${esc(t.gapBadge)}</span> ` : ''}${m.flags.map((f) => `<span class="badge ${stateBadgeClass(f)}">${esc(translateState(f, lang))}</span>`).join(' ') || `<span class="badge b-pass">${esc(t.healthyBadge)}</span>`}</td>
                    <td class="mono" style="word-break:break-all;max-width:170px;">${m.primary ? esc(m.primary.url) : `<span style="color:var(--fail)">${esc(t.noAnswerablePage)}</span>`}</td>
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
            <h2>${esc(t.detailTitle)}</h2>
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
          <div class="inspector-v">${selectedMatch.pages.map((p) => `<div class="mono" style="word-break:break-all">${esc(p.page || '(CSV without Page col)')} (${p.impressions} imp, pos ${p.position.toFixed(1)})</div>`).join('')}</div>
          <div class="inspector-k">${esc(t.internalLinks)}</div>
          <div class="inspector-v">${selectedMatch.linkOpportunities.length ? selectedMatch.linkOpportunities.map((u) => `<span class="mono">${esc(u)}</span>`).join(', ') : `<span style="color:var(--ink-faint)">${esc(t.noLinkOpps)}</span>`}</div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>${esc(t.genAiTitle)}</h2>
          <p>${esc(t.genAiSub)}</p>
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
  `;
}

function renderAiCrawlersView(data: DemoDatasetBundle, state: AppState): string {
  const lang = state.lang;
  const t = getDict(lang).aiCrawlers;
  const geo = data.geoReport;
  const botLogs = data.botLogReport;
  const engines = [...new Set(geo.observations.map((o) => o.engine))];

  const crawlerRuleMap = new Map(geo.crawlerAudit.map((c) => [c.userAgent, c]));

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

  return `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>${esc(t.botAccessTitle)}</h2>
          <p>${esc(t.botAccessSub(botLogs.matchedBotRows, botLogs.totalLogRows, botLogs.mismatchCount))}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <label for="local-file-input" class="btn btn-sm">${esc(t.importRobotsBtn)}</label>
          <label for="local-file-input" class="btn btn-primary btn-sm">${esc(t.importLogsBtn)}</label>
        </div>
      </div>
      <div class="notice-bar">${esc(t.botDisclaimer)}</div>
      <div class="table-wrap" style="margin-bottom:14px;">
        <table>
          <thead>
            <tr>
              <th>${esc(t.colBot)}</th>
              <th>${esc(t.colCategory)}</th>
              <th>${esc(t.colRobotsRule)}</th>
              <th class="num">${esc(t.colHits)}</th>
              <th class="num">${esc(t.col200)}</th>
              <th class="num">${esc(t.col403_429)}</th>
              <th class="num">${esc(t.colMismatches)}</th>
              <th>${esc(t.colStatus)}</th>
            </tr>
          </thead>
          <tbody>
            ${botLogs.byBot
              .map((b) => {
                const rule = crawlerRuleMap.get(b.userAgent);
                const mm = b.disallowedServed200 + b.allowedWafBlocked;
                return `<tr>
                  <td class="mono" style="font-weight:700">${esc(b.userAgent)}</td>
                  <td><span class="badge b-info">${esc(translateState(b.category, lang))}</span></td>
                  <td class="mono">${esc(rule?.matchedRule ?? 'Allow: /')}</td>
                  <td class="num">${b.totalHits}</td>
                  <td class="num">${b.status2xx}</td>
                  <td class="num">${b.status403_429 > 0 ? `<span class="badge b-fail">${b.status403_429}</span>` : '0'}</td>
                  <td class="num">${mm > 0 ? `<span class="badge b-fail">${mm}</span>` : '0'}</td>
                  <td><span class="badge ${stateBadgeClass(b.verdict)}">${esc(translateState(b.verdict, lang))}</span></td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>

      <div>
        <h3 style="margin:0 0 8px;font-size:13px;">${esc(t.mismatchTitle)}</h3>
        <div class="table-wrap" style="max-height:240px;overflow-y:auto;">
          <table>
            <thead>
              <tr><th>${esc(t.colBot)}</th><th>${esc(t.colPathStatus)}</th><th>${esc(t.colDetail)}</th></tr>
            </thead>
            <tbody>
              ${
                botLogs.mismatches.length
                  ? botLogs.mismatches
                      .map(
                        (m) => `<tr>
                          <td class="mono" style="font-weight:700;white-space:nowrap">${esc(m.matchedBot)} <span style="color:var(--ink-faint);font-weight:400">${esc(m.asn ?? '')}</span></td>
                          <td class="mono">${esc(m.path)} <span class="badge b-fail">HTTP ${m.status}</span></td>
                          <td>${esc(m.detail)}</td>
                        </tr>`,
                      )
                      .join('')
                  : `<tr><td colspan="3">${esc(t.noMismatches)}</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="kpi-grid-5">
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiMention)}</div>
        <div class="kpi-value">${pct(geo.metrics.mentionRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiMentionSub(geo.metrics.mentionRate.numerator, geo.metrics.mentionRate.denominator))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiRetrieved)}</div>
        <div class="kpi-value" style="color:var(--retrieved)">${pct(geo.metrics.foundInRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiRetrievedSub(geo.metrics.foundInRate.numerator, geo.metrics.foundInRate.denominator))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiCited)}</div>
        <div class="kpi-value">${pct(geo.metrics.citationRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiCitedSub(geo.metrics.citationRate.numerator, geo.metrics.citationRate.denominator))}</div>
      </div>
      <div class="kpi-card kpi-pass">
        <div class="kpi-label">${esc(t.kpiSupported)}</div>
        <div class="kpi-value" style="color:var(--pass)">${pct(geo.metrics.claimSupportRate.rate)}</div>
        <div class="kpi-sub">${esc(t.kpiSupportedSub(geo.metrics.claimSupportRate.numerator, geo.metrics.claimSupportRate.denominator))}</div>
      </div>
      <div class="kpi-card kpi-error">
        <div class="kpi-label">${esc(t.kpiBlocked)}</div>
        <div class="kpi-value" style="color:var(--fail)">${geo.blockedRuns + geo.excludedRuns}</div>
        <div class="kpi-sub">${esc(t.kpiBlockedSub(geo.blockedRuns, geo.excludedRuns))}</div>
      </div>
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.citationTitle)}</h2>
            <p>${esc(t.citationSub)}</p>
          </div>
        </div>
        <div class="svg-box" style="margin-bottom:12px;">${renderGeoEngineChart(geo, lang)}</div>
        <div class="filters">
          <select id="f-geo-engine" aria-label="${esc(t.colEngine)}">
            <option value="all"${state.geoEngine === 'all' ? ' selected' : ''}>${esc(t.allEngines(engines.length))}</option>
            ${engines.map((e) => `<option value="${esc(e)}"${state.geoEngine === e ? ' selected' : ''}>${esc(e)}</option>`).join('')}
          </select>
          <select id="f-geo-state" aria-label="${esc(t.colVerificationStatus)}">
            <option value="all"${state.geoState === 'all' ? ' selected' : ''}>${esc(t.allStatuses(geo.totalRuns))}</option>
            ${['ClaimSupported', 'Stale', 'Mentioned', 'Retrieved', 'GhostCited', 'Contradicted', 'Blocked', 'Unknown']
              .map((s) => `<option value="${s}"${state.geoState === s ? ' selected' : ''}>${esc(translateState(s, lang))}</option>`)
              .join('')}
          </select>
          <input id="f-geo-query" type="search" placeholder="${esc(t.searchPlaceholder)}" value="${esc(state.geoQuery)}" aria-label="${esc(t.searchPlaceholder)}">
        </div>
        <div class="table-wrap" style="max-height:400px;overflow-y:auto;">
          <table>
            <thead>
              <tr>
                <th>${esc(t.colPrompt)}</th>
                <th>${esc(t.colEngine)}</th>
                <th>${esc(t.colTargetUrl)}</th>
                <th>${esc(t.colVerificationStatus)}</th>
                <th>${esc(t.colVersionSha)}</th>
              </tr>
            </thead>
            <tbody>
              ${filteredObs
                .map((o) => {
                  const statusKey = o.coverageState !== 'Checked' ? 'Blocked' : o.lifecycleState;
                  return `<tr class="clickable${o.evidence_id === selectedObs.evidence_id ? ' selected' : ''}" data-ev="${esc(o.evidence_id)}">
                    <td>
                      <div style="font-weight:600">${esc(o.prompt_id)} · R${o.run_idx}</div>
                      <div style="color:var(--ink-muted)">${esc(o.prompt_text)}</div>
                    </td>
                    <td style="white-space:nowrap">${esc(o.engine)}</td>
                    <td class="mono">${esc(o.target_url)}</td>
                    <td><span class="badge ${stateBadgeClass(statusKey)}">${esc(translateState(statusKey, lang))}</span></td>
                    <td class="mono">${esc(o.page_version_sha.slice(0, 8))}</td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.inspectorTitle)}</h2>
            <p>${esc(t.inspectorSub(selectedObs.evidence_id))}</p>
          </div>
          <span class="badge ${stateBadgeClass(selectedObs.coverageState !== 'Checked' ? 'Blocked' : selectedObs.lifecycleState)}">${esc(translateState(selectedObs.coverageState !== 'Checked' ? 'Blocked' : selectedObs.lifecycleState, lang))}</span>
        </div>
        <div class="inspector-kv">
          <div class="inspector-k">${esc(t.kPrompt)}</div>
          <div class="inspector-v">${esc(selectedObs.prompt_text)}</div>
          <div class="inspector-k">${esc(t.colEngine)}</div>
          <div class="inspector-v mono">${esc(selectedObs.engine)} (${esc(selectedObs.model_version)}) · R${selectedObs.run_idx}</div>
          <div class="inspector-k">${esc(t.colTargetUrl)}</div>
          <div class="inspector-v mono">${esc(selectedObs.target_url)}</div>
          <div class="inspector-k">${esc(t.kFanOut)}</div>
          <div class="inspector-v">${selectedObs.fanOutQueries.length ? `<div class="fanout-row">${selectedObs.fanOutQueries.map((fq) => `<span class="fanout-chip">${esc(fq)}</span>`).join('')}</div>` : `<span style="color:var(--ink-faint)">${esc(t.noFanOut)}</span>`}</div>
          <div class="inspector-k">${esc(t.kPinnedSha)}</div>
          <div class="inspector-v mono">${esc(selectedObs.page_version_sha)} ${selectedObs.current_page_version_sha && selectedObs.current_page_version_sha !== selectedObs.page_version_sha ? `<span style="color:var(--warn)">${esc(t.staleSuffix(selectedObs.current_page_version_sha))}</span>` : esc(t.matchesCurrent)}</div>
          <div class="inspector-k">${esc(t.kExpectedClaim)}</div>
          <div class="inspector-v">${esc(selectedObs.expected_claim)}</div>
          <div class="inspector-k">${esc(t.kObservedAnswer)}</div>
          <div class="inspector-v">${selectedObs.answer_excerpt ? `<div class="blockquote">${esc(selectedObs.answer_excerpt)}</div>` : `<span style="color:var(--fail)">${esc(selectedObs.blocked_reason ?? t.noAnswerReturned)}</span>`}</div>
        </div>
      </div>
    </div>
  `;
}

function renderExperimentsView(data: DemoDatasetBundle, state: AppState): string {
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
      <div class="kpi-card ${exp.srm.passed ? 'kpi-pass' : 'kpi-error'}">
        <div class="kpi-label">${esc(t.kpiSrm)} (&alpha;=${exp.srm.alpha})</div>
        <div class="kpi-value" style="color:${exp.srm.passed ? 'var(--pass)' : 'var(--fail)'}">${esc(exp.srm.passed ? t.srmPassed : t.srmBlocked)}</div>
        <div class="kpi-sub">${esc(t.srmSub((exp.srm.observedRatio * 100).toFixed(1), exp.srm.chiSquare.toFixed(2), exp.srm.pValue < 0.001 ? exp.srm.pValue.toExponential(2) : exp.srm.pValue.toFixed(3)))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiLag)}</div>
        <div class="kpi-value">${exp.timelineCheck.postIndexDays.toFixed(0)}d <span style="font-size:13px;color:var(--ink-muted)">${esc(t.postIndexUnit)}</span></div>
        <div class="kpi-sub">${esc(t.lagSub(exp.timelineCheck.crawlLagDays.toFixed(0), exp.timelineCheck.indexLagDays.toFixed(0), exp.timelineCheck.minPostIndexDays))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiCuped)}</div>
        <div class="kpi-value">${exp.upliftBlocked || !exp.cupedMetrics ? `<span style="color:var(--fail)">${esc(t.cupedRefused)}</span>` : `+${exp.cupedMetrics.adjustedUpliftPct.toFixed(2)}%`}</div>
        <div class="kpi-sub">${exp.upliftBlocked || !exp.cupedMetrics ? esc(t.cupedBlockedSub) : esc(t.cupedSub(exp.cupedMetrics.varianceReductionPct.toFixed(1), exp.cupedMetrics.ci95LowPct.toFixed(1), exp.cupedMetrics.ci95HighPct.toFixed(1)))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(t.kpiVerdict)}</div>
        <div class="kpi-value"><span class="badge ${stateBadgeClass(exp.verdict)}" style="font-size:14px;padding:4px 10px;">${esc(translateState(exp.verdict, lang))}</span></div>
        <div class="kpi-sub">${esc(t.verdictSub(exp.owner, exp.protocolHash.slice(0, 10)))}</div>
      </div>
    </div>

    <div class="notice-bar ${exp.upliftBlocked ? 'danger' : 'pass'}">
      <strong>${esc(exp.experimentId)} (${esc(exp.title)}):</strong> ${esc(exp.verdictReason)}
      ${exp.contamination.warning ? `<div style="margin-top:4px;"><strong>${esc(t.contaminationLogPrefix)}</strong> ${esc(exp.contamination.warning)}</div>` : ''}
    </div>

    <div class="split-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${esc(t.timelineTitle)}</h2>
            <p class="mono">deployed=${esc(exp.timestamps.deployed_at.slice(0, 10))} → crawled=${esc(exp.timestamps.crawled_at.slice(0, 10))} → indexed=${esc(exp.timestamps.indexed_at.slice(0, 10))} → observed=${esc(exp.timestamps.observed_at.slice(0, 10))}</p>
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
                <td class="mono">${esc(exp.protocolHash.slice(0, 20))}…</td>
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

function renderWhyNotAiView(state: AppState): string {
  const t = getDict(state.lang).whyNotAi;
  return `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>${esc(t.introTitle)}</h2>
          <p>${esc(t.introBody)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-jump-tab="audit">${esc(t.ctaAudit)}</button>
          <button type="button" class="btn btn-sm" data-jump-tab="performance">${esc(t.ctaPerf)}</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${esc(t.colCapability)}</th>
              <th>${esc(t.colChatAi)}</th>
              <th>${esc(t.colLedger)}</th>
              <th>${esc(t.colLiveProof)}</th>
            </tr>
          </thead>
          <tbody>
            ${t.rows
              .map(
                (r) => `<tr>
                  <td style="font-weight:700;min-width:190px;">${esc(r.capability)}</td>
                  <td style="color:var(--ink-muted)">${esc(r.chatAi)}</td>
                  <td>${esc(r.ledger)}</td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-sm" data-jump-tab="${r.proofTab}">${esc(r.proofLabel)}</button>
                  </td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function navIconSvg(id: TabId): string {
  const common = 'class="nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  if (id === 'audit') {
    return `<svg ${common}><path d="M9 12l2 2 4-4"/><path d="M5 3h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>`;
  }
  if (id === 'performance') {
    return `<svg ${common}><path d="M3 15l5-5 4 3 5-7"/><path d="M3 17h14"/></svg>`;
  }
  if (id === 'ai-crawlers') {
    return `<svg ${common}><rect x="4" y="6" width="12" height="10" rx="2"/><path d="M10 2v4M7 11h.01M13 11h.01M8 14h4"/></svg>`;
  }
  if (id === 'experiments') {
    return `<svg ${common}><path d="M7 3v5l-4 7a1 1 0 0 0 .88 1.5h12.24A1 1 0 0 0 17 15l-4-7V3"/><path d="M6 3h8"/></svg>`;
  }
  return `<svg ${common}><circle cx="10" cy="10" r="8"/><path d="M8 7.5a2 2 0 1 1 2.8 1.8c-.7.4-.8.9-.8 1.7"/><path d="M10 14.5h.01"/></svg>`;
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
    issueSeverity: 'all',
    expandedIssueId: getIssuesList(baseData)[0]?.id ?? null,
    copiedIssueId: null,
    pasteInput: '',
    pasteError: null,
    pastedHtmlResult: null,
    pastedSitemapResult: null,
    contractLocale: 'all',
    contractStatus: 'all',
    selectedRoute: null,
    ledgerFlag: 'all',
    ledgerLocale: 'all',
    ledgerSearch: '',
    selectedKeyword: null,
    geoEngine: 'all',
    geoState: 'all',
    geoQuery: '',
    selectedEvidenceId: null,
    selectedExpIdx: 0,
  };

  const handleParsedText = (filename: string, text: string): TabId | null => {
    const kind = detectLocalImportKind(filename, text);
    if (kind === 'unknown') return null;

    if (kind === 'gsc-csv') {
      const res = applyGscCsvToBundle(data, text, filename);
      data = res.bundle;
      state.ledgerFlag = 'all';
      state.ledgerLocale = 'all';
      state.ledgerSearch = '';
      state.selectedKeyword = data.ledgerReport.matches[0]?.keyword ?? null;
      importedSummaries = [...importedSummaries.filter((s) => s.kind !== 'gsc-csv'), res.summary];
      return 'performance';
    }
    if (kind === 'robots-txt') {
      activeRobotsTxt = text;
      const res = applyRobotsTxtToBundle(
        data,
        baseData.geoReport,
        text,
        activeBotLogRows,
        filename,
      );
      data = res.bundle;
      importedSummaries = [...importedSummaries.filter((s) => s.kind !== 'robots-txt'), res.summary];
      return 'ai-crawlers';
    }
    if (kind === 'llms-txt') {
      const res = applyLlmsTxtToBundle(data, text, filename);
      data = res.bundle;
      importedSummaries = [...importedSummaries.filter((s) => s.kind !== 'llms-txt'), res.summary];
      return 'audit';
    }
    if (kind === 'bot-logs-jsonl') {
      const res = applyBotLogsToBundle(data, text, activeRobotsTxt, filename);
      data = res.bundle;
      activeBotLogRows = res.rows;
      importedSummaries = [...importedSummaries.filter((s) => s.kind !== 'bot-logs-jsonl'), res.summary];
      return 'ai-crawlers';
    }
    if (kind === 'html') {
      const res = runLocalHtmlAudit(text, data.domain, filename);
      state.pastedHtmlResult = res.result;
      state.pastedSitemapResult = null;
      importedSummaries = [...importedSummaries.filter((s) => s.kind !== 'html'), res.summary];
      return 'audit';
    }
    if (kind === 'sitemap-xml') {
      const res = runLocalSitemapAudit(text, data, filename);
      state.pastedSitemapResult = res.result;
      state.pastedHtmlResult = null;
      importedSummaries = [...importedSummaries.filter((s) => s.kind !== 'sitemap-xml'), res.summary];
      return 'audit';
    }
    return null;
  };

  const render = () => {
    const activeEl = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
    const focusId = activeEl?.id;
    const selStart =
      focusId === 'f-geo-query' || focusId === 'f-ledger-search' || focusId === 'paste-audit-input'
        ? activeEl?.selectionStart ?? null
        : null;
    const selEnd =
      focusId === 'f-geo-query' || focusId === 'f-ledger-search' || focusId === 'paste-audit-input'
        ? activeEl?.selectionEnd ?? null
        : null;

    const dict = getDict(state.lang);
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('lang', state.lang === 'zh' ? 'zh-CN' : 'en');
    document.title = dict.pageTitle;

    const issues = getIssuesList(data);
    const errorCount = issues
      .filter((i) => i.severity === 'error')
      .reduce((s, i) => s + i.affectedUrls.length, 0);

    const navItems: { id: TabId; label: string; count?: number }[] = [
      { id: 'audit', label: dict.nav.audit, count: errorCount },
      { id: 'performance', label: dict.nav.performance },
      { id: 'ai-crawlers', label: dict.nav.aiCrawlers, count: data.botLogReport.mismatchCount || undefined },
      { id: 'experiments', label: dict.nav.experiments },
      { id: 'why-not-ai', label: dict.nav.whyNotAi },
    ];

    let viewTitle = dict.viewHeaders.auditTitle;
    let viewSub = dict.viewHeaders.auditSub;
    let body = '';

    if (state.tab === 'audit') {
      viewTitle = dict.viewHeaders.auditTitle;
      viewSub = dict.viewHeaders.auditSub;
      body = renderSiteAuditView(data, state);
    } else if (state.tab === 'performance') {
      viewTitle = dict.viewHeaders.performanceTitle;
      viewSub = dict.viewHeaders.performanceSub;
      body = renderSearchPerformanceView(data, state);
    } else if (state.tab === 'ai-crawlers') {
      viewTitle = dict.viewHeaders.aiCrawlersTitle;
      viewSub = dict.viewHeaders.aiCrawlersSub;
      body = renderAiCrawlersView(data, state);
    } else if (state.tab === 'experiments') {
      viewTitle = dict.viewHeaders.experimentsTitle;
      viewSub = dict.viewHeaders.experimentsSub;
      body = renderExperimentsView(data, state);
    } else {
      viewTitle = dict.viewHeaders.whyNotAiTitle;
      viewSub = dict.viewHeaders.whyNotAiSub;
      body = renderWhyNotAiView(state);
    }

    const domainLabel = data.domain.replace(/^https?:\/\//u, '');

    root.innerHTML = `
      <div class="app-layout">
        <aside class="sidebar" aria-label="Console navigation">
          <div>
            <div class="sidebar-brand">
              <div class="brand-row">
                <div class="brand-title">seo-geo-ledger</div>
                <span class="version-tag">v1.3.0</span>
              </div>
              <div class="site-pill">
                <span class="site-dot" aria-hidden="true"></span>
                <span>${esc(domainLabel)}</span>
              </div>
            </div>
            <nav class="sidebar-nav" aria-label="Primary sections">
              ${navItems
                .map(
                  (item) => `<button type="button" class="nav-item${state.tab === item.id ? ' active' : ''}" data-tab="${item.id}">
                    <span class="nav-item-left">${navIconSvg(item.id)}<span>${esc(item.label)}</span></span>
                    ${item.count !== undefined && item.count > 0 ? `<span class="nav-count">${item.count}</span>` : ''}
                  </button>`,
                )
                .join('')}
            </nav>
          </div>
          <div class="sidebar-footer">
            <div class="sidebar-meta-line">${data.contractReport.checkedPages} URLs · ${data.ledgerReport.totalQueries} queries</div>
            <div class="sidebar-actions">
              <button type="button" class="side-btn" id="lang-toggle">${state.lang === 'zh' ? 'EN / 中文' : '中文 / EN'}</button>
              <button type="button" class="side-btn" id="theme-toggle">${esc(state.theme === 'light' ? dict.darkMode : dict.lightMode)}</button>
            </div>
            <button type="button" class="side-btn" id="btn-reset-sample-side">${esc(dict.resetBtn)}</button>
          </div>
        </aside>

        <div class="workspace">
          <header class="topbar">
            <div class="topbar-title-wrap">
              <h1>${esc(viewTitle)}</h1>
              <p>${esc(viewSub)}</p>
            </div>
            <div class="topbar-actions">
              ${
                importedSummaries.length > 0
                  ? `<span class="pill pill-local">${esc(dict.localActivePill(importedSummaries.length))}</span>`
                  : `<span class="pill">${esc(dict.sampleTelemetryPill)}</span>`
              }
              <label for="local-file-input" class="btn btn-primary">${esc(dict.importBtn)}</label>
              <input id="local-file-input" type="file" multiple accept=".html,.htm,.xml,.csv,.txt,.jsonl,.ndjson,.json" class="sr-only">
            </div>
          </header>

          <main class="main-content">
            ${
              importedSummaries.length > 0 || importError
                ? `<div class="import-status-strip">
                    ${importedSummaries
                      .map(
                        (s) =>
                          `<span class="import-chip">✓ ${esc(s.filename)} — ${esc(state.lang === 'zh' ? s.detailZh : s.detailEn)}</span>`,
                      )
                      .join('')}
                    ${importError ? `<span class="import-error" role="alert">${esc(importError)}</span>` : ''}
                  </div>`
                : ''
            }
            ${body}
          </main>
        </div>
      </div>
    `;

    bindEvents(render, state, {
      onFiles: async (files: FileList | File[]) => {
        const list = Array.from(files);
        if (list.length === 0) return;
        importError = null;
        const touchedTabs = new Set<TabId>();

        for (const file of list) {
          try {
            const text = await file.text();
            const targetTab = handleParsedText(file.name, text);
            if (!targetTab) {
              importError = dict.importBar.unsupportedFile(file.name);
              continue;
            }
            touchedTabs.add(targetTab);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            importError = dict.importBar.parseFailed(file.name, msg);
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
      onAuditPaste: () => {
        const ta = document.getElementById('paste-audit-input') as HTMLTextAreaElement | null;
        const raw = (ta?.value ?? state.pasteInput).trim();
        state.pasteInput = raw;
        state.pasteError = null;
        if (!raw) {
          state.pasteError = dict.siteAudit.pasteEmptyError;
          render();
          return;
        }
        try {
          const targetTab = handleParsedText('pasted-input', raw);
          if (!targetTab) {
            state.pasteError = dict.siteAudit.pasteUnknownError;
          } else if (targetTab !== state.tab && targetTab !== 'audit') {
            state.tab = targetTab;
            syncUrl(targetTab, state.lang);
          }
        } catch (err) {
          state.pasteError = err instanceof Error ? err.message : String(err);
        }
        render();
      },
      onLoadSamplePaste: (kind: 'html' | 'robots' | 'sitemap') => {
        state.pasteError = null;
        if (kind === 'html') {
          state.pasteInput = `<!doctype html>
<html lang="en">
<head>
  <title>Staging PR: Astro Fourfold Static Blog Deployment & SEO Guide (2026)</title>
  <meta name="description" content="A static-first personal publication starter for independent authors, engineers, researchers, and creators organizing writing, columns, projects, research, and galleries.">
  <link rel="canonical" href="https://liyuk.com/en/projects/2026/08/astro-fourfold/">
  <link rel="alternate" hreflang="en" href="https://liyuk.com/en/projects/2026/08/astro-fourfold/">
</head>
<body>
  <main><h1>Fourfold Deployment Guide</h1><p>Static Astro publication starter.</p></main>
</body>
</html>`;
        } else if (kind === 'robots') {
          state.pasteInput = [
            'User-agent: OAI-SearchBot',
            'Disallow: /en/projects/2026/08/astro-fourfold/',
            '',
            'User-agent: GPTBot',
            'Disallow: /',
            '',
            'User-agent: *',
            'Allow: /',
            'Sitemap: https://liyuk.com/sitemap-index.xml',
          ].join('\n');
        } else {
          state.pasteInput = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            '  <url><loc>https://liyuk.com/projects/2026/08/astro-fourfold/</loc></url>',
            '  <url><loc>https://liyuk.com/en/projects/2026/08/astro-fourfold/</loc></url>',
            '  <url><loc>https://external-cdn.example/unowned/</loc></url>',
            '</urlset>',
          ].join('\n');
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
        state.issueSeverity = 'all';
        state.expandedIssueId = getIssuesList(baseData)[0]?.id ?? null;
        state.pasteInput = '';
        state.pasteError = null;
        state.pastedHtmlResult = null;
        state.pastedSitemapResult = null;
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
      onCopyFix: (issueId: string) => {
        const target = getIssuesList(data).find((i) => i.id === issueId);
        if (target && navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(target.fixSnippet);
        }
        state.copiedIssueId = issueId;
        render();
      },
    });

    if (focusId === 'f-geo-query' || focusId === 'f-ledger-search' || focusId === 'paste-audit-input') {
      const nextInput = document.getElementById(focusId) as HTMLInputElement | HTMLTextAreaElement | null;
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
    onAuditPaste: () => void;
    onLoadSamplePaste: (kind: 'html' | 'robots' | 'sitemap') => void;
    onDownloadSampleCsv: () => void;
    onResetSample: () => void;
    onCopyFix: (issueId: string) => void;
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

  document.getElementById('paste-audit-input')?.addEventListener('input', (e) => {
    state.pasteInput = (e.target as HTMLTextAreaElement).value;
  });
  document.getElementById('btn-audit-paste')?.addEventListener('click', () => {
    handlers.onAuditPaste();
  });
  document.getElementById('btn-sample-html')?.addEventListener('click', () => {
    handlers.onLoadSamplePaste('html');
  });
  document.getElementById('btn-sample-robots')?.addEventListener('click', () => {
    handlers.onLoadSamplePaste('robots');
  });
  document.getElementById('btn-sample-sitemap')?.addEventListener('click', () => {
    handlers.onLoadSamplePaste('sitemap');
  });

  document.getElementById('btn-download-sample-csv')?.addEventListener('click', () => {
    handlers.onDownloadSampleCsv();
  });

  document.getElementById('btn-reset-sample')?.addEventListener('click', () => {
    handlers.onResetSample();
  });
  document.getElementById('btn-reset-sample-side')?.addEventListener('click', () => {
    handlers.onResetSample();
  });

  for (const btn of document.querySelectorAll<HTMLElement>('[data-tab]')) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.tab as TabId;
      state.tab = next;
      syncUrl(next, state.lang);
      render();
      window.scrollTo(0, 0);
    });
  }

  for (const btn of document.querySelectorAll<HTMLElement>('[data-jump-tab]')) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.jumpTab as TabId;
      state.tab = next;
      syncUrl(next, state.lang);
      render();
      window.scrollTo(0, 0);
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-isev]')) {
    el.addEventListener('click', () => {
      state.issueSeverity = el.dataset.isev as AppState['issueSeverity'];
      state.expandedIssueId = null;
      render();
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-issue]')) {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = el.dataset.issue ?? null;
      state.expandedIssueId = state.expandedIssueId === id ? null : id;
      render();
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-copy-fix]')) {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = el.dataset.copyFix;
      if (id) handlers.onCopyFix(id);
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-lflag]')) {
    el.addEventListener('click', () => {
      state.ledgerFlag = el.dataset.lflag ?? 'all';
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
