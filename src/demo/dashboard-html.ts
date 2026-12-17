import type { DemoDatasetBundle } from '../shared/types.ts';

export const DASHBOARD_CSS = `
:root {
  --sidebar-bg: #0f172a;
  --sidebar-surface: #1e293b;
  --sidebar-border: #1e293b;
  --sidebar-text: #e2e8f0;
  --sidebar-muted: #94a3b8;
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-alt: #f1f5f9;
  --ink: #0f172a;
  --ink-muted: #475569;
  --ink-faint: #64748b;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --primary: #2563eb;
  --primary-hover: #1d4ed8;
  --primary-soft: #eff6ff;
  --pass: #15803d;
  --pass-bg: #dcfce7;
  --warn: #b45309;
  --warn-bg: #fef3c7;
  --fail: #dc2626;
  --fail-bg: #fee2e2;
  --info: #0369a1;
  --info-bg: #e0f2fe;
  --retrieved: #6d28d9;
  --retrieved-bg: #ede9fe;
  --blocked: #475569;
  --blocked-bg: #e2e8f0;
  --shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  --radius: 8px;
  --radius-sm: 5px;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}

html[data-theme="dark"] {
  --sidebar-bg: #020617;
  --sidebar-surface: #0f172a;
  --sidebar-border: #1e293b;
  --bg: #0b1120;
  --surface: #111827;
  --surface-alt: #1e293b;
  --ink: #f8fafc;
  --ink-muted: #cbd5e1;
  --ink-faint: #94a3b8;
  --border: #1f2937;
  --border-strong: #334155;
  --primary: #3b82f6;
  --primary-hover: #60a5fa;
  --primary-soft: rgba(59, 130, 246, 0.16);
  --pass: #4ade80;
  --pass-bg: rgba(34, 197, 94, 0.16);
  --warn: #fbbf24;
  --warn-bg: rgba(251, 191, 36, 0.16);
  --fail: #f87171;
  --fail-bg: rgba(248, 113, 113, 0.16);
  --info: #38bdf8;
  --info-bg: rgba(56, 189, 248, 0.16);
  --retrieved: #c4b5fd;
  --retrieved-bg: rgba(139, 92, 246, 0.18);
  --blocked: #cbd5e1;
  --blocked-bg: #1e293b;
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}

*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 13.5px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.app-layout {
  display: grid;
  grid-template-columns: 228px minmax(0, 1fr);
  min-height: 100vh;
}

.sidebar {
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
  border-right: 1px solid var(--sidebar-border);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: sticky;
  top: 0;
  height: 100vh;
  padding: 16px 12px;
}

.sidebar-brand {
  padding: 4px 8px 14px;
  border-bottom: 1px solid var(--sidebar-border);
}

.brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.brand-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #ffffff;
}

.version-tag {
  font-family: var(--mono);
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(37, 99, 235, 0.25);
  color: #93c5fd;
  border: 1px solid rgba(59, 130, 246, 0.35);
}

.site-pill {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  background: var(--sidebar-surface);
  font-family: var(--mono);
  font-size: 11.5px;
  color: #cbd5e1;
}

.site-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
  flex-shrink: 0;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 14px;
}

.nav-item {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--sidebar-muted);
  border-radius: 6px;
  padding: 9px 10px;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  transition: background 0.14s ease, color 0.14s ease;
}

.nav-item:hover {
  background: var(--sidebar-surface);
  color: #ffffff;
}

.nav-item.active {
  background: var(--primary);
  color: #ffffff;
  font-weight: 600;
}

.nav-item-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.nav-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  opacity: 0.9;
}

.nav-count {
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(220, 38, 38, 0.22);
  color: #fca5a5;
}

.nav-item.active .nav-count {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}

.sidebar-footer {
  padding-top: 12px;
  border-top: 1px solid var(--sidebar-border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sidebar-meta-line {
  font-size: 11px;
  color: var(--sidebar-muted);
  padding: 0 4px 4px;
  font-family: var(--mono);
}

.sidebar-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.side-btn {
  appearance: none;
  border: 1px solid #334155;
  background: var(--sidebar-surface);
  color: #e2e8f0;
  border-radius: var(--radius-sm);
  padding: 6px 8px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
}

.side-btn:hover {
  background: #334155;
  color: #ffffff;
}

.workspace {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  padding: 14px 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.topbar-title-wrap h1 {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--ink);
}

.topbar-title-wrap p {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--ink-muted);
}

.topbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.main-content {
  padding: 18px 24px 44px;
  max-width: 1360px;
  width: 100%;
}

.btn {
  appearance: none;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink);
  border-radius: var(--radius-sm);
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  text-decoration: none;
  transition: background 0.14s ease, border-color 0.14s ease;
}

.btn:hover { background: var(--surface-alt); border-color: var(--ink-faint); }
.btn.active {
  background: var(--ink);
  color: var(--surface);
  border-color: var(--ink);
}

.btn-primary {
  background: var(--primary);
  color: #ffffff;
  border-color: var(--primary);
}
.btn-primary:hover {
  background: var(--primary-hover);
  border-color: var(--primary-hover);
  color: #ffffff;
}

.btn-sm {
  padding: 4px 9px;
  font-size: 11.5px;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
  color: var(--ink-muted);
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.pill-local {
  border-color: var(--pass);
  background: var(--pass-bg);
  color: var(--pass);
}

.import-status-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.import-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  background: var(--pass-bg);
  color: var(--pass);
  font-family: var(--mono);
  font-size: 11.5px;
  font-weight: 600;
}

.import-error {
  padding: 5px 10px;
  border-radius: var(--radius-sm);
  background: var(--fail-bg);
  color: var(--fail);
  font-size: 12px;
  font-weight: 600;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.kpi-grid-5 {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.kpi-grid-6 {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.kpi-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 13px 14px;
  box-shadow: var(--shadow);
}

.kpi-card.kpi-error { border-top: 3px solid var(--fail); }
.kpi-card.kpi-warn { border-top: 3px solid var(--warn); }
.kpi-card.kpi-info { border-top: 3px solid var(--primary); }
.kpi-card.kpi-pass { border-top: 3px solid var(--pass); }

.kpi-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-faint);
}

.kpi-value {
  margin-top: 5px;
  font-family: var(--mono);
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.kpi-sub {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--ink-muted);
  font-variant-numeric: tabular-nums;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px 18px;
  box-shadow: var(--shadow);
  margin-bottom: 16px;
}

.panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
}

.panel-head p {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ink-muted);
}

.split-2 {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.filter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.filter-tab {
  appearance: none;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink-muted);
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.filter-tab:hover {
  background: var(--surface-alt);
  color: var(--ink);
}

.filter-tab.active {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.filters select,
.filters input {
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 12px;
  font-family: var(--sans);
}

.filters input[type="search"] { min-width: 230px; }

.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.b-pass { background: var(--pass-bg); color: var(--pass); }
.b-warn { background: var(--warn-bg); color: var(--warn); }
.b-fail { background: var(--fail-bg); color: var(--fail); }
.b-info { background: var(--info-bg); color: var(--info); }
.b-retrieved { background: var(--retrieved-bg); color: var(--retrieved); }
.b-blocked { background: var(--blocked-bg); color: var(--blocked); }

.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 6px;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

th, td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}

th {
  background: var(--surface-alt);
  color: var(--ink-muted);
  font-weight: 700;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
}

tr:last-child td { border-bottom: none; }
tr.clickable { cursor: pointer; }
tr.clickable:hover td { background: var(--surface-alt); }
tr.selected td { background: var(--primary-soft); }

.issue-drilldown td {
  background: var(--surface-alt);
  padding: 12px 14px;
}

.drilldown-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.url-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.url-list li {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 6px 9px;
  font-size: 12px;
}

.code-fix-box {
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 6px;
  padding: 10px 12px;
  font-family: var(--mono);
  font-size: 11.5px;
  line-height: 1.5;
  overflow-x: auto;
  margin: 6px 0 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.paste-auditor {
  border: 1.5px dashed var(--border-strong);
  border-radius: var(--radius);
  padding: 14px 16px;
  background: var(--surface);
  margin-bottom: 16px;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.paste-auditor.drag-over {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.paste-textarea {
  width: 100%;
  min-height: 106px;
  margin-top: 8px;
  padding: 10px 12px;
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1.45;
  resize: vertical;
}

.notice-bar {
  border: 1px solid var(--border);
  border-left: 3px solid var(--primary);
  background: var(--surface);
  border-radius: 6px;
  padding: 9px 12px;
  font-size: 12px;
  color: var(--ink-muted);
  margin-bottom: 14px;
}

.notice-bar.warn { border-left-color: var(--warn); }
.notice-bar.danger { border-left-color: var(--fail); }
.notice-bar.pass { border-left-color: var(--pass); }

.mono { font-family: var(--mono); font-size: 11.5px; }
.num { font-family: var(--mono); text-align: right; white-space: nowrap; }

.inspector-kv {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr);
  gap: 6px 12px;
  font-size: 12px;
}
.inspector-k { color: var(--ink-faint); font-weight: 600; }
.inspector-v { word-break: break-word; }

.blockquote {
  margin: 4px 0 0;
  padding: 8px 10px;
  border-left: 3px solid var(--primary);
  background: var(--surface-alt);
  border-radius: 4px;
  font-size: 12px;
}

.fanout-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}
.fanout-chip {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 10.5px;
  font-family: var(--mono);
  background: var(--surface-alt);
  color: var(--ink-muted);
  border: 1px solid var(--border);
}

.svg-box {
  width: 100%;
  overflow: hidden;
}

@media (max-width: 1240px) {
  .kpi-grid-6 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .kpi-grid-5 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .split-2, .drilldown-grid { grid-template-columns: 1fr; }
}

@media (max-width: 920px) {
  .app-layout { grid-template-columns: 1fr; }
  .sidebar {
    position: static;
    height: auto;
    flex-direction: column;
    gap: 10px;
  }
  .sidebar-nav {
    flex-direction: row;
    flex-wrap: wrap;
    margin-top: 4px;
  }
  .kpi-grid, .kpi-grid-5, .kpi-grid-6 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 600px) {
  .main-content { padding: 14px 12px 32px; }
  .topbar { padding: 12px; }
  .kpi-grid, .kpi-grid-5, .kpi-grid-6 { grid-template-columns: 1fr; }
  .inspector-kv { grid-template-columns: 1fr; }
}
`;

export function buildDashboardHtml(
  dataset: DemoDatasetBundle,
  scriptSrc = './assets/web/main.js',
): string {
  const jsonPayload = JSON.stringify(dataset).replace(/<\//gu, '<\\/');
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>seo-geo-ledger — Technical SEO, GSC &amp; AI Crawler Console</title>
  <meta name="description" content="Local-first Ahrefs-style Site Audit, Google Search Console opportunity ledger, AI crawler vs CDN log verification, and frozen SEO experiments.">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%230F172A'/%3E%3Crect x='2' y='11' width='12' height='2.5' rx='1' fill='%232563EB'/%3E%3Ctext x='8' y='9.5' font-size='8.5' font-family='sans-serif' font-weight='700' text-anchor='middle' fill='%23F8FAFC'%3ES%3C/text%3E%3C/svg%3E">
  <style>${DASHBOARD_CSS}</style>
</head>
<body>
  <div id="app">
    <noscript>Enable JavaScript to use the seo-geo-ledger workspace.</noscript>
  </div>
  <script id="sgl-demo-data" type="application/json">${jsonPayload}</script>
  <script type="module" src="${scriptSrc}"></script>
</body>
</html>
`;
}
