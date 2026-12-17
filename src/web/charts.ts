import type {
  BucketBaseline,
  ExperimentCheckResult,
  GeoEvaluationReport,
  KeywordMatchResult,
  LedgerWeeklyStat,
} from '../shared/types.ts';
import { getDict, type UiLang } from './i18n.ts';

function esc(str: string): string {
  return str
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
}

export function renderGscPerformanceChart(
  matches: KeywordMatchResult[],
  lang: UiLang = 'en',
): string {
  const t = getDict(lang).charts;
  const byWeek = new Map<string, { week: string; clicks: number; impressions: number }>();
  for (const m of matches) {
    for (const w of m.weekly) {
      const cur = byWeek.get(w.week) ?? { week: w.week, clicks: 0, impressions: 0 };
      cur.clicks += w.clicks;
      cur.impressions += w.impressions;
      byWeek.set(w.week, cur);
    }
  }
  const series = [...byWeek.values()].sort((a, b) => a.week.localeCompare(b.week));
  if (series.length === 0) return '';

  const width = 680;
  const height = 196;
  const padL = 44;
  const padR = 46;
  const padT = 24;
  const padB = 34;
  const w = width - padL - padR;
  const h = height - padT - padB;
  const maxImp = Math.max(10, ...series.map((s) => s.impressions));
  const maxClicks = Math.max(5, ...series.map((s) => s.clicks));
  const stepX = w / Math.max(1, series.length - 1);

  const toX = (i: number) => padL + i * stepX;
  const toImpY = (v: number) => padT + h - (v / maxImp) * h;
  const toClickY = (v: number) => padT + h - (v / maxClicks) * h;

  const clickPts = series.map((s, i) => `${toX(i).toFixed(1)},${toClickY(s.clicks).toFixed(1)}`).join(' ');
  const impPts = series.map((s, i) => `${toX(i).toFixed(1)},${toImpY(s.impressions).toFixed(1)}`).join(' ');
  const clickArea = [
    `${toX(0).toFixed(1)},${(padT + h).toFixed(1)}`,
    ...series.map((s, i) => `${toX(i).toFixed(1)},${toClickY(s.clicks).toFixed(1)}`),
    `${toX(series.length - 1).toFixed(1)},${(padT + h).toFixed(1)}`,
  ].join(' ');

  const xLabels = series
    .map((s, i) => {
      if (i !== 0 && i !== series.length - 1 && i % 3 !== 0) return '';
      return `<text x="${toX(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7">${esc(s.week.replace(/^\d{4}-/u, ''))}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${esc(t.gscTrendAria)}">
    <line x1="${padL}" y1="${padT + h}" x2="${width - padR}" y2="${padT + h}" stroke="currentColor" stroke-opacity="0.18"/>
    <line x1="${padL}" y1="${padT}" x2="${width - padR}" y2="${padT}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
    <polygon points="${clickArea}" fill="#2563eb" opacity="0.10"/>
    <polyline fill="none" stroke="#7c3aed" stroke-width="2" stroke-dasharray="4 3" points="${impPts}"/>
    <polyline fill="none" stroke="#2563eb" stroke-width="2.5" points="${clickPts}"/>
    <text x="${padL}" y="14" font-size="10.5" font-weight="600" fill="#2563eb">● ${esc(t.gscClicksLabel)}</text>
    <text x="${padL + 115}" y="14" font-size="10.5" font-weight="600" fill="#7c3aed">┈ ${esc(t.gscImpressionsLabel)}</text>
    <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" font-size="10" fill="#2563eb">${maxClicks}</text>
    <text x="${width - padR + 6}" y="${padT + 4}" text-anchor="start" font-size="10" fill="#7c3aed">${maxImp}</text>
    ${xLabels}
  </svg>`;
}

export function renderGeoEngineChart(report: GeoEvaluationReport, lang: UiLang = 'en'): string {
  const t = getDict(lang).charts;
  const engines = [...new Set(report.observations.map((o) => o.engine))];
  const categories = [
    { key: 'ClaimSupported', label: t.geoLegend.Supported, color: '#16a34a' },
    { key: 'Retrieved', label: t.geoLegend.Retrieved, color: '#7c3aed' },
    { key: 'Mentioned', label: t.geoLegend.Mentioned, color: '#2563eb' },
    { key: 'GhostCited', label: t.geoLegend.GhostCited, color: '#d97706' },
    { key: 'Stale', label: t.geoLegend.Stale, color: '#ea580c' },
    { key: 'Contradicted', label: t.geoLegend.Contradicted, color: '#dc2626' },
    { key: 'Blocked', label: t.geoLegend.Blocked, color: '#475569' },
    { key: 'Unknown', label: t.geoLegend.Unknown, color: '#cbd5e1' },
  ] as const;

  const rowH = 38;
  const padL = 132;
  const padR = 24;
  const width = 760;
  const chartW = width - padL - padR;
  const height = 34 + engines.length * rowH + 38;

  const bars = engines
    .map((engine, idx) => {
      const obs = report.observations.filter((o) => o.engine === engine);
      const total = Math.max(1, obs.length);
      let cursor = padL;
      const y = 26 + idx * rowH;

      const segments = categories
        .map((cat) => {
          const count = obs.filter((o) => {
            if (cat.key === 'Blocked') return o.coverageState !== 'Checked';
            if (cat.key === 'Mentioned') {
              return (
                o.coverageState === 'Checked' &&
                (o.lifecycleState === 'Mentioned' || o.lifecycleState === 'Unverified')
              );
            }
            return o.coverageState === 'Checked' && o.lifecycleState === cat.key;
          }).length;
          if (!count) return '';
          const w = (count / total) * chartW;
          const rect = `<rect x="${cursor.toFixed(1)}" y="${y}" width="${Math.max(2, w - 1).toFixed(1)}" height="22" rx="3" fill="${cat.color}"><title>${esc(engine)} · ${esc(cat.label)}: ${count}/${total}</title></rect>`;
          const text =
            w >= 26
              ? `<text x="${(cursor + w / 2).toFixed(1)}" y="${y + 15}" text-anchor="middle" font-size="11" font-weight="700" fill="${cat.key === 'Unknown' ? '#0f172a' : '#ffffff'}">${count}</text>`
              : '';
          cursor += w;
          return rect + text;
        })
        .join('');

      return `<text x="${padL - 10}" y="${y + 15}" text-anchor="end" font-size="12" font-weight="600" fill="currentColor">${esc(engine)}</text>${segments}`;
    })
    .join('');

  const legend = categories
    .map((cat, i) => {
      const x = 14 + (i % 4) * 185;
      const y = height - 22 + Math.floor(i / 4) * 16;
      return `<rect x="${x}" y="${y - 9}" width="10" height="10" rx="2" fill="${cat.color}"/><text x="${x + 15}" y="${y}" font-size="11" fill="currentColor">${esc(cat.label)}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height + 12}" width="100%" role="img" aria-label="${esc(t.geoAria)}">${bars}${legend}</svg>`;
}

export function renderCtrBaselineChart(baselines: BucketBaseline[], lang: UiLang = 'en'): string {
  const t = getDict(lang).charts;
  const width = 560;
  const height = 196;
  const padL = 42;
  const padR = 14;
  const padT = 22;
  const padB = 34;
  const w = width - padL - padR;
  const h = height - padT - padB;
  const maxCtr = Math.max(0.08, ...baselines.map((b) => b.medianCtr * 1.25));
  const barSlot = w / Math.max(1, baselines.length);

  const items = baselines
    .map((b, i) => {
      const x = padL + i * barSlot + barSlot * 0.16;
      const bw = barSlot * 0.68;
      const bh = (b.medianCtr / maxCtr) * h;
      const y = padT + h - bh;
      const halfY = padT + h - bh / 2;
      const pctLabel = `${(b.medianCtr * 100).toFixed(1)}%`;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" rx="3" fill="#2563eb" opacity="0.88">
          <title>${esc(t.ctrTooltip(b.bucketLabel, pctLabel, b.sampleCount))}</title>
        </rect>
        <line x1="${x.toFixed(1)}" y1="${halfY.toFixed(1)}" x2="${(x + bw).toFixed(1)}" y2="${halfY.toFixed(1)}" stroke="#dc2626" stroke-width="2" stroke-dasharray="3 2"/>
        <text x="${(x + bw / 2).toFixed(1)}" y="${Math.max(12, y - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">${pctLabel}</text>
        <text x="${(x + bw / 2).toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="10.5" fill="currentColor">${esc(b.bucketLabel)}</text>
      `;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${esc(t.ctrAria)}">
    <line x1="${padL}" y1="${padT + h}" x2="${width - padR}" y2="${padT + h}" stroke="currentColor" stroke-opacity="0.22"/>
    ${items}
    <text x="${padL}" y="13" font-size="10" fill="currentColor" opacity="0.75">${esc(t.ctrLegend)}</text>
  </svg>`;
}

export function renderSparkline(weekly: LedgerWeeklyStat[], lang: UiLang = 'en'): string {
  const t = getDict(lang).charts;
  const width = 340;
  const height = 78;
  const pad = 12;
  if (!weekly.length) return '';
  const maxImp = Math.max(1, ...weekly.map((w) => w.impressions));
  const stepX = (width - pad * 2) / Math.max(1, weekly.length - 1);
  const pts = weekly
    .map((w, idx) => {
      const x = pad + idx * stepX;
      const y = height - pad - (w.impressions / maxImp) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const last = weekly[weekly.length - 1]!;
  const first = weekly[0]!;
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${esc(t.sparkAria)}">
    <polyline fill="none" stroke="#2563eb" stroke-width="2.2" points="${pts}"/>
    <text x="${pad}" y="${height - 1}" font-size="10" fill="currentColor" opacity="0.7">${esc(first.week)}</text>
    <text x="${width - pad}" y="${height - 1}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.7">${esc(last.week)}</text>
  </svg>`;
}

export function renderExperimentTimelineChart(exp: ExperimentCheckResult, lang: UiLang = 'en'): string {
  const t = getDict(lang).charts;
  const series = exp.dailySeries;
  const width = 760;
  const height = 248;
  const padL = 46;
  const padR = 46;
  const padT = 38;
  const padB = 44;
  const w = width - padL - padR;
  const h = height - padT - padB;
  if (!series.length) return '';

  const allVals = series.flatMap((d) => [d.treatmentMean, d.controlMean]);
  const minV = Math.min(...allVals) * 0.92;
  const maxV = Math.max(...allVals) * 1.08;
  const spanV = Math.max(1, maxV - minV);
  const stepX = w / Math.max(1, series.length - 1);

  const toX = (i: number) => padL + i * stepX;
  const toY = (v: number) => padT + h - ((v - minV) / spanV) * h;
  const toPctY = (pct: number) => padT + h - (pct / 100) * h;

  const tPts = series.map((d, i) => `${toX(i).toFixed(1)},${toY(d.treatmentMean).toFixed(1)}`).join(' ');
  const cPts = series.map((d, i) => `${toX(i).toFixed(1)},${toY(d.controlMean).toFixed(1)}`).join(' ');
  const idxArea = [
    `${toX(0).toFixed(1)},${(padT + h).toFixed(1)}`,
    ...series.map((d, i) => `${toX(i).toFixed(1)},${toPctY(d.indexedSharePct).toFixed(1)}`),
    `${toX(series.length - 1).toFixed(1)},${(padT + h).toFixed(1)}`,
  ].join(' ');

  let lastMarkerX = -999;
  let staggerLevel = 0;
  const markers = series
    .map((d, i) => {
      if (!d.eventMarker) return '';
      const x = toX(i);
      if (x - lastMarkerX < 92) staggerLevel = (staggerLevel + 1) % 2;
      else staggerLevel = 0;
      lastMarkerX = x;
      const isTrap = d.eventMarker === 'hotspot_spike';
      const stroke = isTrap ? '#dc2626' : '#2563eb';
      const labelY = staggerLevel === 0 ? padT - 20 : padT - 6;
      const markerLabel = t.expMarkers[d.eventMarker] ?? d.eventMarker;
      return `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + h}" stroke="${stroke}" stroke-dasharray="3 3" stroke-width="1.4"/>
        <text x="${x.toFixed(1)}" y="${labelY}" text-anchor="${i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'}" font-size="10.5" font-weight="700" fill="${stroke}">${esc(markerLabel)}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${esc(t.expAria)}">
    <polygon points="${idxArea}" fill="#2563eb" opacity="0.09"/>
    <line x1="${padL}" y1="${padT + h}" x2="${width - padR}" y2="${padT + h}" stroke="currentColor" stroke-opacity="0.22"/>
    ${markers}
    <polyline fill="none" stroke="#64748b" stroke-width="2" stroke-dasharray="5 3" points="${cPts}"/>
    <polyline fill="none" stroke="${exp.upliftBlocked ? '#dc2626' : '#16a34a'}" stroke-width="2.6" points="${tPts}"/>
    <text x="${padL}" y="${padT + h + 16}" font-size="10.5" fill="currentColor" opacity="0.75">${esc(t.expDay(1, series[0]!.date))}</text>
    <text x="${width - padR}" y="${padT + h + 16}" text-anchor="end" font-size="10.5" fill="currentColor" opacity="0.75">${esc(t.expDay(series.length, series[series.length - 1]!.date))}</text>
    <text x="${padL}" y="${height - 6}" font-size="10.5" font-weight="600" fill="${exp.upliftBlocked ? '#dc2626' : '#16a34a'}">${esc(exp.upliftBlocked ? t.expLegendBlocked : t.expLegendClean)}</text>
  </svg>`;
}
