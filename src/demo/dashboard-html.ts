import type { DemoDatasetBundle } from '../shared/types.ts';

export const DASHBOARD_CSS = `
:root {
  --bg: #f6f8fb;
  --surface: #ffffff;
  --surface-alt: #f1f5f9;
  --ink: #0f172a;
  --ink-muted: #475569;
  --ink-faint: #64748b;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --accent: #0f766e;
  --accent-soft: #ccfbf1;
  --pass: #15803d;
  --pass-bg: #dcfce7;
  --warn: #b45309;
  --warn-bg: #fef3c7;
  --fail: #b91c1c;
  --fail-bg: #fee2e2;
  --info: #0369a1;
  --info-bg: #e0f2fe;
  --retrieved: #6d28d9;
  --retrieved-bg: #ede9fe;
  --blocked: #475569;
  --blocked-bg: #e2e8f0;
  --shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  --radius: 10px;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}

html[data-theme="dark"] {
  --bg: #0b1120;
  --surface: #111827;
  --surface-alt: #1e293b;
  --ink: #f1f5f9;
  --ink-muted: #cbd5e1;
  --ink-faint: #94a3b8;
  --border: #1e293b;
  --border-strong: #334155;
  --accent: #2dd4bf;
  --accent-soft: rgba(45, 212, 191, 0.14);
  --pass: #4ade80;
  --pass-bg: rgba(74, 222, 128, 0.15);
  --warn: #fbbf24;
  --warn-bg: rgba(251, 191, 36, 0.15);
  --fail: #f87171;
  --fail-bg: rgba(248, 113, 113, 0.16);
  --info: #38bdf8;
  --info-bg: rgba(56, 189, 248, 0.15);
  --retrieved: #c4b5fd;
  --retrieved-bg: rgba(139, 92, 246, 0.18);
  --blocked: #cbd5e1;
  --blocked-bg: #334155;
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
}

*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

.shell {
  max-width: 1380px;
  margin: 0 auto;
  padding: 18px 24px 48px;
}

.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.brand-block h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-block p {
  margin: 4px 0 0;
  color: var(--ink-muted);
  font-size: 13px;
}

.topbar-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink-muted);
  font-variant-numeric: tabular-nums;
}

.pill-guard {
  background: var(--fail-bg);
  color: var(--fail);
  border-color: transparent;
}

.btn {
  appearance: none;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink);
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn:hover { background: var(--surface-alt); }
.btn.active {
  background: var(--ink);
  color: var(--surface);
  border-color: var(--ink);
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 18px;
}

.tab-btn {
  appearance: none;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink-muted);
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: var(--shadow);
  transition: all 0.15s ease;
}

.tab-btn:hover {
  border-color: var(--border-strong);
  color: var(--ink);
}

.tab-btn.active {
  border-color: var(--accent);
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 0 0 2px var(--accent-soft);
}

.tab-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  font-size: 11px;
  font-family: var(--mono);
  background: var(--surface-alt);
  color: var(--ink-muted);
}

.tab-btn.active .tab-num {
  background: var(--accent);
  color: #ffffff;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.kpi-grid.kpi-grid-5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.kpi-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px 16px;
  box-shadow: var(--shadow);
}

.kpi-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-faint);
}

.kpi-value {
  margin-top: 6px;
  font-size: 26px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.kpi-sub {
  margin-top: 4px;
  font-size: 12px;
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
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  font-family: var(--sans);
}

.filters input { min-width: 250px; }

.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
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

.fanout-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}
.fanout-chip {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10.5px;
  font-family: var(--mono);
  background: var(--surface-alt);
  color: var(--ink-muted);
  border: 1px solid var(--border);
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 8px;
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
tr.selected td { background: var(--accent-soft); }

.mono { font-family: var(--mono); font-size: 11.5px; }
.num { text-align: right; white-space: nowrap; }

.notice {
  border: 1px solid var(--border-strong);
  border-left: 4px solid var(--warn);
  background: var(--surface-alt);
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 12.5px;
  margin-bottom: 14px;
}
.notice.danger { border-left-color: var(--fail); }
.notice.pass { border-left-color: var(--pass); }
.notice.info { border-left-color: var(--info); }

.run-strip {
  display: inline-flex;
  gap: 4px;
  flex-wrap: wrap;
}
.run-chip {
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  padding: 2px 6px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  background: var(--surface);
  color: var(--ink);
}
.run-chip.active { outline: 2px solid var(--accent); }

.inspector-kv {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 6px 12px;
  font-size: 12px;
}
.inspector-k { color: var(--ink-faint); font-weight: 600; }
.inspector-v { word-break: break-word; }

.blockquote {
  margin: 8px 0 0;
  padding: 8px 10px;
  border-left: 3px solid var(--accent);
  background: var(--surface-alt);
  border-radius: 4px;
  font-size: 12px;
}

.svg-box {
  width: 100%;
  overflow: hidden;
}

@media (max-width: 1160px) {
  .kpi-grid, .kpi-grid.kpi-grid-5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .split-2 { grid-template-columns: 1fr; }
}

@media (max-width: 680px) {
  .shell { padding: 14px 12px 32px; }
  .kpi-grid, .kpi-grid.kpi-grid-5 { grid-template-columns: 1fr; }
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
  <title>seo-geo-ledger — Evidence-First SEO &amp; GEO Engineering Dashboard</title>
  <meta name="description" content="Synthetic verifiable demo dashboard for seo-geo-ledger: Tri-Label GEO Evidence State Machine, GSC & GenAI Ledger, Dual-Phase Page Contract, and Frozen-Timeline SRM Experiments.">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%230f766e'/%3E%3Ctext x='8' y='12' font-size='10' font-family='monospace' text-anchor='middle' fill='white'%3ES%3C/text%3E%3C/svg%3E">
  <style>${DASHBOARD_CSS}</style>
</head>
<body>
  <div id="app">
    <noscript>Enable JavaScript to inspect the interactive seo-geo-ledger dashboard.</noscript>
  </div>
  <script id="sgl-demo-data" type="application/json">${jsonPayload}</script>
  <script type="module" src="${scriptSrc}"></script>
</body>
</html>
`;
}
