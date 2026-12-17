import type { DemoDatasetBundle } from '../shared/types.ts';

export const DASHBOARD_CSS = `
:root {
  --bg: #f8f7f4;
  --surface: #fffdf9;
  --surface-alt: #f1efe9;
  --ink: #14181f;
  --ink-muted: #464c56;
  --ink-faint: #5c6370;
  --border: #dcd6ca;
  --border-strong: #bfb7a8;
  --vermilion: #c2410c;
  --vermilion-soft: #ffedd5;
  --accent: #0f766e;
  --accent-soft: #ccfbf1;
  --pass: #0f766e;
  --pass-bg: #e6f4f1;
  --warn: #b45309;
  --warn-bg: #fef3c7;
  --fail: #b91c1c;
  --fail-bg: #fee2e2;
  --info: #1e40af;
  --info-bg: #dbeafe;
  --retrieved: #6d28d9;
  --retrieved-bg: #ede9fe;
  --blocked: #3f4652;
  --blocked-bg: #e7e4dc;
  --shadow: 0 1px 2px rgba(20, 24, 31, 0.04);
  --radius: 4px;
  --serif: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, "Noto Serif SC", "Songti SC", "STSong", serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}

html[data-theme="dark"] {
  --bg: #111317;
  --surface: #181b20;
  --surface-alt: #21252c;
  --ink: #f3f1ec;
  --ink-muted: #c6c1b7;
  --ink-faint: #9e988e;
  --border: #2c313a;
  --border-strong: #3e4552;
  --vermilion: #fb923c;
  --vermilion-soft: rgba(251, 146, 60, 0.16);
  --accent: #2dd4bf;
  --accent-soft: rgba(45, 212, 191, 0.14);
  --pass: #2dd4bf;
  --pass-bg: rgba(45, 212, 191, 0.15);
  --warn: #fbbf24;
  --warn-bg: rgba(251, 191, 36, 0.15);
  --fail: #f87171;
  --fail-bg: rgba(248, 113, 113, 0.16);
  --info: #93c5fd;
  --info-bg: rgba(59, 130, 246, 0.18);
  --retrieved: #c4b5fd;
  --retrieved-bg: rgba(139, 92, 246, 0.18);
  --blocked: #d4d0c8;
  --blocked-bg: #2c313a;
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.38);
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

.shell {
  max-width: 1380px;
  margin: 0 auto;
  padding: 16px 24px 48px;
}

.topbar {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0 14px;
  border-top: 2px solid var(--ink);
  border-bottom: 4px double var(--ink);
}

.editorial-kicker {
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-transform: uppercase;
  color: var(--vermilion);
  margin-bottom: 2px;
}

.brand-block h1 {
  margin: 0;
  font-family: var(--serif);
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.brand-block p {
  margin: 4px 0 0;
  color: var(--ink-muted);
  font-size: 13px;
}

.topbar-meta {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius);
  font-size: 12px;
  font-weight: 600;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink-muted);
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.pill-local {
  border-color: var(--accent);
  background: var(--pass-bg);
  color: var(--pass);
}

.btn {
  appearance: none;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink);
  border-radius: var(--radius);
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  text-decoration: none;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn:hover { background: var(--surface-alt); border-color: var(--ink); }
.btn.active {
  background: var(--ink);
  color: var(--surface);
  border-color: var(--ink);
}

.btn-vermilion {
  background: var(--vermilion);
  color: #ffffff;
  border-color: var(--vermilion);
}

.btn-vermilion:hover {
  background: #9a3412;
  border-color: #9a3412;
  color: #ffffff;
}

html[data-theme="dark"] .btn-vermilion {
  color: #14181f;
}

html[data-theme="dark"] .btn-vermilion:hover {
  background: #fdba74;
  border-color: #fdba74;
  color: #14181f;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 14px 0 12px;
}

.tab-btn {
  appearance: none;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink-muted);
  border-radius: var(--radius);
  padding: 9px 14px;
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
  border-color: var(--ink);
  border-top: 2px solid var(--vermilion);
  background: var(--surface);
  color: var(--ink);
}

.tab-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 3px;
  font-size: 11px;
  font-family: var(--mono);
  background: var(--surface-alt);
  color: var(--ink-muted);
}

.tab-btn.active .tab-num {
  background: var(--vermilion);
  color: #ffffff;
}

html[data-theme="dark"] .tab-btn.active .tab-num {
  color: #14181f;
}

.import-bar {
  background: var(--surface);
  border: 1.5px dashed var(--border-strong);
  border-radius: var(--radius);
  padding: 10px 14px;
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.import-bar.drag-over {
  border-color: var(--vermilion);
  background: var(--vermilion-soft);
}

.import-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.import-lead {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.import-desc {
  font-size: 12.5px;
  color: var(--ink-muted);
}

.import-formats {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}

.format-tag {
  font-family: var(--mono);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--ink);
}

.import-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.import-status-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-top: 6px;
  border-top: 1px solid var(--border);
  font-size: 12px;
}

.import-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 3px;
  background: var(--pass-bg);
  color: var(--pass);
  font-family: var(--mono);
  font-size: 11.5px;
  font-weight: 600;
}

.import-error {
  padding: 4px 10px;
  border-radius: 3px;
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

.kpi-grid.kpi-grid-5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.kpi-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-top: 2px solid var(--border-strong);
  border-radius: var(--radius);
  padding: 13px 15px;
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
  font-family: var(--mono);
  font-size: 25px;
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
  padding: 15px 17px;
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
  font-family: var(--serif);
  font-size: 16px;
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
  border-radius: var(--radius);
  padding: 6px 10px;
  font-size: 12px;
  font-family: var(--sans);
}

.filters input { min-width: 240px; }

.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 3px;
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
  border-radius: 3px;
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
  border-radius: var(--radius);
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
.num { font-family: var(--mono); text-align: right; white-space: nowrap; }

.notice {
  border: 1px solid var(--border-strong);
  border-left: 4px solid var(--warn);
  background: var(--surface);
  border-radius: var(--radius);
  padding: 10px 14px;
  font-size: 12.5px;
  margin-bottom: 14px;
}
.notice.danger { border-left-color: var(--vermilion); }
.notice.pass { border-left-color: var(--pass); }
.notice.info { border-left-color: var(--accent); }

.run-strip {
  display: inline-flex;
  gap: 4px;
  flex-wrap: wrap;
}
.run-chip {
  border: 1px solid var(--border-strong);
  border-radius: 3px;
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
  border-radius: 3px;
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

@media (max-width: 860px) {
  .topbar { flex-wrap: wrap; align-items: flex-start; }
  .topbar-meta { flex-wrap: wrap; }
}

@media (max-width: 680px) {
  .shell { padding: 12px 12px 32px; }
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
  <title>seo-geo-ledger — Evidence-First SEO &amp; GEO Engineering Ledger</title>
  <meta name="description" content="Evidence-first SEO & GEO engineering ledger with 100% browser-local GSC CSV, robots.txt, llms.txt, and CDN bot-log verification.">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='2' fill='%2314181F'/%3E%3Crect x='1' y='12' width='14' height='3' fill='%23C2410C'/%3E%3Ctext x='8' y='10' font-size='9' font-family='Georgia,serif' font-weight='700' text-anchor='middle' fill='%23F8F7F4'%3ES%3C/text%3E%3C/svg%3E">
  <style>${DASHBOARD_CSS}</style>
</head>
<body>
  <div id="app">
    <noscript>Enable JavaScript to inspect the interactive seo-geo-ledger workspace.</noscript>
  </div>
  <script id="sgl-demo-data" type="application/json">${jsonPayload}</script>
  <script type="module" src="${scriptSrc}"></script>
</body>
</html>
`;
}
