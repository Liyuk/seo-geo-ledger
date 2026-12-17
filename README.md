# seo-geo-ledger

**Evidence-first SEO & GEO engineering ledger — build-time page contracts, append-only GSC & GenAI signals, frozen-timeline experiments, and replayable claim-support verification (zero black-box scores).**

[![CI](https://github.com/Liyuk/seo-geo-ledger/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/seo-geo-ledger/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[Live Interactive 5-View Console](https://liyuk.github.io/seo-geo-ledger/) · [中文文档 (README.zh-CN.md)](README.zh-CN.md) · [Competitive Landscape](docs/COMPETITIVE_LANDSCAPE.md) · [Project Engineering Story (ZH)](docs/PROJECT_STORY.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

---

## Why This Exists

Most search and generative-answer tooling splits into disconnected layers or hides broken evidence behind vanity numbers:

1. **Composite `0–100` "GEO Scores" hide failure modes.** Being mentioned, being cited with a URL, and having the cited passage actually support the answer claim are three separate events. Collapsing them hides answers that cite your URL while giving wrong troubleshooting steps, and benchmarked LLM audit skills have been caught skipping `robots.txt`-blocked pages while fabricating missing-schema passes.
2. **Asking ChatGPT to "audit my SEO" fails on deterministic engineering checks.** Chat prompts cannot validate reciprocal `hreflang` across 200 HTML pages, reconcile `robots.txt` against Cloudflare WAF `403/429` logs, compute site-calibrated medians across 5,000+ GSC rows without uploading private logs, or fail a PR with exit code `1` / `2`.
3. **Static site builds, GSC demand ledgers, and experiments live in separate silos.** Pre-deploy HTML contracts, append-only Search Console queries, December 2026 GenAI API aggregates (which omit rank position), and Sample Ratio Mismatch (SRM) gates need one local-first ledger that never leaks private query logs into `dist/`.

`seo-geo-ledger` connects all of them in **Node 24 + strict TypeScript** with **zero runtime dependencies** and **zero external CDN dependencies** — presented as a **5-view Ahrefs/GSC-style local console** (`Site Audit`, `Search Performance`, `AI Crawlers & Citations`, `Experiments & Drops`, and `Why Not Just Ask AI?`) seeded with **44 real public `liyuk.com` bilingual URLs + 3 labeled staging PR regression fixtures**.

![seo-geo-ledger v1.3.0 Ahrefs-Style Site Audit Console](docs/screenshots/hero.webp)

---

## 100% Browser-Local Workflow (Zero Upload)

Open the [interactive console](https://liyuk.github.io/seo-geo-ledger/) (or serve `docs/` locally) and paste or drop local files directly in the browser:

- **Instant Paste & Drop HTML / Sitemap Auditor (`Site Audit`):** Paste raw HTML, `robots.txt`, `sitemap.xml`, or `Queries.csv` — or drag & drop local files — to run 60-column visual title width (`CJK=2, ASCII=1`), canonical, `hreflang`, SSR body, JSON-LD, and sitemap origin checks 100% client-side with copyable fix snippets.
- **Google Search Console `Queries.csv` (`Search Performance`):** Supports both English (`Top queries,Clicks,Impressions,CTR,Position`) and Chinese (`热门查询,点击次数,展示次数,点击率,排名`) exports, dynamically recalculating the 4-card GSC strip, 12-week trend chart, rank-bucket median CTR baselines, `Striking Distance (Pos 8–20)` / `Low-CTR` / `Cannibalization` / `Content Gaps` tabs, and the 3-Question Answerability Gate.
- **`robots.txt`, `llms.txt` & CDN Bot Logs (`.jsonl`) (`AI Crawlers & Citations`):** Live re-evaluates RFC 9309 crawler policy coverage across `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, and `Googlebot`, flagging `Disallowed → 200` and `Allowed → WAF 403/429` mismatches alongside `llms.txt` navigation hygiene.
- **Instant Testing Helpers:** Click **Download Sample CSV** (EN/ZH) or the **Load Sample HTML / robots.txt / sitemap.xml** presets to test immediately, and **Reset Data** to restore the deterministic `liyuk.com` baseline at any time.

---

## Core Capabilities

### 1. Tri-Label GEO Evidence State Machine, `Found-in` & Bot Log Analyzer (`src/geo/`)
- **No composite `0–100` score.** Reports explicit numerators and denominators for `MentionRate`, `FoundInRate` (retrieved in search snippets/grounding without a citation URL), `CitationRate`, `ClaimSupportRate`, `CitedSupportRate`, and `GhostCitationRate` (links emitted without brand mention or claim support).
- Records sub-query fan-outs (`fanOutQueries[]`) and tracks every `(prompt_id, engine, run_idx, page_version_sha)` across:
  - **Coverage Guard:** `Checked | Blocked | Excluded | Unknown | NotApplicable`
  - **Presence:** `NotMentioned | Retrieved (Found-in) | Mentioned | Cited`
  - **Claim Verification:** `ClaimSupported | Contradicted | Unverified | Stale | NotApplicable`
- **Audit Integrity Guard:** Parses RFC 9309 `robots.txt` for `Googlebot`, `Google-Extended`, `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, `ClaudeBot`, and `Claude-User`. `Blocked` (403/429/WAF), `Excluded`, and `Unknown` states can **never** be coerced into `Pass`, `Retrieved`, or `0`.
- **AI Bot Server/CDN Log Analyzer (`geo bot-logs`):** Compares `robots.txt` rules against JSONL HTTP access logs for `OAI-SearchBot`, `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, and `Googlebot` — catching disallowed bots still receiving `200` and allowed bots blocked by WAF `403`/`429`.
- **SHA-256 Provenance & Repeat-Run Stochasticity:** Pins `page_version_sha`, `claim_hash`, and `evidence_snapshot_sha256`; automatically marks observations `Stale` when the source page hash drifts; enforces `repeat_n >= 3` on BYOK adapters (`OpenAI`, `Perplexity`, `Anthropic`, `Gemini`, `Ollama`) and ships a deterministic offline replay runner (`--answers`).

![AI Crawlers & Citation Verification Log Analyzer](docs/screenshots/contract-tab.webp)

### 2. Dual-Phase Page Contract Gate, `llms.txt` Hygiene & 301 Migration Auditor (`src/audit/`)
- Parameterized via `--origin` (no hardcoded domains) for any static HTML build (`dist/`, `out/`, `public/`).
- Audits single self-canonical URLs, bidirectional `hreflang` reciprocity, JSON-LD `@graph` completeness, `60`-column SEO title visual width (`CJK = 2`, `ASCII = 1`), `noindex` sitemap exclusion, SSR body extractability (flagging empty JS shells and soft 404s), intrinsic OG image byte dimensions (`WebP/PNG/JPEG/GIF/SVG`), `robots.txt`, and optional **`llms.txt` navigation hygiene** (verifying every linked URL exists in built `dist/`, is not `noindex`, and matches `<link rel="canonical">` — explicitly labeled as navigation hygiene, never a citation guarantee).
- Audits 301/308 migration CSVs (`old_url, new_url, action, reason, canonical_target, owner, test_case, rollback_note`) for multi-hop chains, redirect cycles, canonical conflicts, homepage dump antipatterns, live 1-hop replay, and `Mapping Coverage`.

### 3. Append-Only Local GSC & Segregated GenAI Ledger (`src/ledger/`)
- **Fail-closed privacy boundary:** Refuses to store GSC snapshots inside tracked/build directories (`dist/`, `docs/`, `public/`, `content/`).
- Deduplicates append-only JSONL snapshots on `date|page|query` (latest wins) across bilingual EN/ZH GSC CSV exports and Search Analytics API JSON.
- **Segregated GenAI table:** Stores December 2026 Google Search Console GenAI aggregates (`ai-overviews`, `ai-mode`, `discover`) and Bing AI Performance grounding samples with `positionAvailable: false` and `queryBreakdownAvailable: false` (never fabricating rank `0`).
- Computes site-calibrated rank-bucket median CTR baselines, classifies `sprint` (pos 8–20), `low-ctr` (`< median/2`), `cannibalization`, `declining`, `new`, `Content Gaps`, and `Internal Link Opportunities`, rejects meta-keyword stuffing, and enforces an explicit **3-Question Answerability Gate** + `Useful Page Rate`.

![GSC Search Performance & Opportunity Console](docs/screenshots/ledger-tab.webp)

### 4. Frozen-Timeline SEO Experiment & Incident Triage Engine (`src/experiments/`)
- Freezes pre-launch specs with canonical SHA-256 (`unit`, `splitKey`, `primaryMetric`, `guardrails`, `minWindowDays`, `minPostIndexDays`).
- Tracks all **4 staggered timestamps** (`deployed_at` → `crawled_at` → `indexed_at` → `observed_at`) to prevent crawl/index lag from causing false negatives.
- Runs **Sample Ratio Mismatch (Pearson $\chi^2$, $df=1$)** and **version-consistency checks** *before* unlocking uplift or CUPED variance reduction — failed SRM physically blocks uplift calculations (`BlockedBySRM`).
- Preserves marked contamination rows (`hotspot_page`, `cdn_split_leak`, `botFlagged`) without silent deletion, constrains verdicts to `Adopt | Extend | Rollback | Refuted | BlockedBySRM`, and generates strict 6-layer **Incident Triage Packets** preserving `"checked_unchanged"` negative evidence alongside an idempotent submission/indexing queue (`acknowledged !== indexed`).

![Experiments & 6-Step Traffic-Drop Checklist](docs/screenshots/experiment-timeline.webp)

---

## Quick Start

Requires **Node `>= 24.0.0`** (pinned at `24.18.0` in `.node-version`).

```bash
git clone https://github.com/Liyuk/seo-geo-ledger.git
cd seo-geo-ledger
npm ci
npm run typecheck
npm test
npm run build:demo
```

Preview the deterministic 5-view bilingual (`?lang=en` / `?lang=zh`) `liyuk.com` console locally:

```bash
python3 -m http.server 8080 --directory docs
# Open http://localhost:8080/?tab=audit&lang=en | ?tab=performance | ?tab=ai-crawlers | ?tab=experiments | ?tab=why-not-ai
```

---

## CLI & Read-Only MCP Usage

```bash
# Audit static build HTML contracts + optional llms.txt hygiene + 301 migration CSV
node bin/seo-geo-ledger.mjs audit-pages --dist dist --origin https://example.com --migrations migrations.csv --json

# Ingest Search Console CSV / API JSON / GenAI aggregate rows into git-ignored .seo-geo-ledger/
node bin/seo-geo-ledger.mjs ledger ingest --csv Queries.csv --date 2026-12-14
node bin/seo-geo-ledger.mjs ledger ingest --genai-json genai-aggregate.json
node bin/seo-geo-ledger.mjs ledger report --dist dist --origin https://example.com --out .seo-geo-ledger/weekly.md

# Audit robots.txt, compare CDN/server bot access logs, and replay GEO observations
node bin/seo-geo-ledger.mjs geo robots --robots dist/robots.txt --url /docs/rate-limits/
node bin/seo-geo-ledger.mjs geo bot-logs --robots dist/robots.txt --logs access.jsonl --json
node bin/seo-geo-ledger.mjs geo eval --answers replay.json --pages pages.json --robots dist/robots.txt --min-runs 3 --json

# Check frozen experiment protocol (SRM + crawl lag + CUPED) & incident triage packet
node bin/seo-geo-ledger.mjs exp check --spec spec.json --observations obs.json --events events.json --json
node bin/seo-geo-ledger.mjs exp triage --packet incident.json --json

# Start read-only JSON-RPC stdio MCP server (6 read-only tools)
node bin/seo-geo-ledger.mjs --mcp
```

## Programmatic Package Exports

```ts
import { auditPages, auditMigrationRules } from 'seo-geo-ledger/audit';
import { evaluateGeoLedger, analyzeBotLogs, auditRobotsPolicies } from 'seo-geo-ledger/geo';
import { parseGscCsv, buildLedgerReport } from 'seo-geo-ledger/ledger';
import { evaluateExperimentProtocol, buildIncidentTriagePacket } from 'seo-geo-ledger/experiments';
```

---

## Competitor Capabilities Fused vs Intentionally Excluded

| Reference Tool | Capabilities Fused in `seo-geo-ledger` (`v1.3.0`) | Intentionally Excluded (and Why) |
|---|---|---|
| **geo-seo-claude** | AI crawler `robots.txt` checks & optional `llms.txt` inspection (bounded as navigation hygiene) | **Composite `0–100` GEO scores & agency PDF sales funnels** — vanity scores mask contradicted claims and `robots.txt`-skipped false passes |
| **Elmo** | Re-derivable raw answers, `fanOutQueries[]` sub-query fan-outs, read-only MCP interface | **Docker + PostgreSQL + browser scraper runtime** — keeps the repo zero-runtime-dep and git-native |
| **Peec AI** | Server/CDN AI bot log vs `robots.txt` analyzer (`geo bot-logs`) & explicit claim verification | **Hosted multi-tenant SaaS & 5–25 prompt fact-check caps** — engineers keep full log ownership locally |
| **Ahrefs Site Audit & Brand Radar** | Severity-grouped Issues table (`Error`/`Warning`/`Notice`) with copyable HTML/redirect fixes + `Retrieved (Found-in)` (`FoundInRate`) | **Proprietary backlink/search-volume index lock-in** — focuses on verifiable first-party builds, GSC exports, and replay provenance |
| **Unlighthouse** | Automated whole-build template sweeps across every built route | **Headless Chromium requirement for HTML contract gates** — deterministic static checks run in milliseconds in CI |
| **Screaming Frog** | Canonical, bidirectional `hreflang`, redirect chain/cycle & 301 migration `Mapping Coverage` checks | **Per-seat desktop GUI licenses & manual crawl exports** — designed as an automated pre-deploy CI & migration CSV gate |

## Who Should NOT Use This

- **Marketing teams wanting a hosted SaaS UI & daily consumer browser scraping:** Use **Peec AI**, **Otterly.AI**, **Profound**, or self-host **Elmo**.
- **Agencies selling automated 0–100 PDF audit decks:** Use **geo-seo-claude** or **Semrush**; `seo-geo-ledger` deliberately refuses to emit vanity grades.
- **Enterprise 100k–10M+ URL visual site crawlers:** Use **Screaming Frog SEO Spider** or **SiteOne Crawler**.
- **Automated bulk AI article generators:** `seo-geo-ledger` builds demand ledgers, answerability gates, and retirement queues — it never auto-publishes content.
- **Third-party backlink & search-volume databases:** **Ahrefs** and **Semrush** own off-page link graphs.

See [docs/COMPETITIVE_LANDSCAPE.md](docs/COMPETITIVE_LANDSCAPE.md) for the full verified 2026-12 comparison matrix.

---

## Contributing, Security & License

- [CONTRIBUTING.md](CONTRIBUTING.md) — Local verification, engineering invariants, and crawler rule updates
- [SECURITY.md](SECURITY.md) — Privacy boundaries and vulnerability reporting
- [CHANGELOG.md](CHANGELOG.md) — Release history (`v1.3.0`)
- MIT — see [LICENSE](LICENSE).
