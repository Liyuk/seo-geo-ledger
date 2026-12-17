# Changelog

All notable changes to `seo-geo-ledger` are documented in this file.

## [1.3.0] - 2026-12-17

### Added
- **Real Public `liyuk.com` Bilingual Snapshot + 3 Staging PR Regression Fixtures (`src/demo/real-site-snapshot.ts`):**
  - Replaced synthetic `"Acme Cloud"` demo strings with 44 real published (`draft !== true`) bilingual URLs from `liyuk.com` (real titles, descriptions, canonicals, `hreflang`, word counts, internal links, and `public/robots.txt`) spanning Astro Fourfold, Quota Router, Comment 101, Gifting Framework, VLESS Reality, Blog RAG, Technical SEO, AI Six-to-Eighty, openbars, and home-ledger-harness.
  - Added 3 clearly-labeled deliberate regression fixtures: a simulated staging PR missing reciprocal `en` `hreflang`, a 68-column SEO title truncation case (`TITLE_OVER_BUDGET`), and a redirect loop in `migrations.csv` (`MIGRATION_REDIRECT_LOOP`).
  - Marked GSC telemetry, CDN bot logs, and experiment series transparently as sample datasets until local files are dropped.
- **Browser-Safe HTML, Sitemap & Ahrefs-Style Issues Core (`src/audit/html-core.ts`, `src/audit/site-audit-issues.ts`):**
  - Extracted zero-Node-dependency `auditSingleHtmlString`, `auditSitemapXmlString`, and `buildSiteAuditIssues` grouping issues by `Error` / `Warning` / `Notice` with affected URLs, `% of Crawled`, and exact copyable HTML/header/redirect fix snippets.
  - Added Instant Paste & Drop Local Auditor in `Site Audit` supporting raw page HTML, `robots.txt`, `sitemap.xml`, `llms.txt`, `Queries.csv`, and `.jsonl` bot logs 100% locally in the browser.
- **`Why Not Just Ask AI?` Engineering Comparison View (`src/web/main.ts`, `src/web/i18n.ts`):**
  - Added a 5-row concrete engineering comparison demonstrating where chat prompts fail or hallucinate (200-page reciprocal `hreflang` graphs, `robots.txt`/WAF-blocked honesty, 5,000+ row site-calibrated GSC medians, CDN `200/403` vs `robots.txt` reconciliation, and deterministic CI exit codes / SRM gates).

### Changed
- **Authentic Ahrefs / GSC / Screaming Frog Left-Sidebar Console (`src/demo/dashboard-html.ts`, `src/web/main.ts`, `src/web/charts.ts`, `src/web/i18n.ts`):**
  - Replaced the editorial newsprint masthead and manifesto banners with a clean `228px` dark slate (`#0F172A`) left-sidebar SaaS workspace (`#F8FAFC` / `#FFFFFF` cards, `#2563EB` Ahrefs-blue actions, red/amber/blue/green severity tags) across 5 views: `Site Audit`, `Search Performance`, `AI Crawlers & Citations`, `Experiments & Drops`, and `Why Not Just Ask AI?`.
  - Added classic 4-card GSC summary strip + 12-week Clicks/Impressions SVG trend chart and human-readable AI citation verification labels (`Verified & Supported`, `Cited Outdated Version`, `Mentioned · No Link`, `Blocked`) while still refusing to emit fake `0–100` composite scores.

## [1.2.0] - 2026-12-17

### Added
- **100% Browser-Local File Drop / Import Workflow (`src/shared/browser-import.ts`, `src/web/main.ts`):**
  - Added drag-and-drop dropzone and multi-file `<input type="file" multiple>` supporting **Google Search Console `Queries.csv`** (both English `Top queries,Clicks,Impressions,CTR,Position` and Chinese `热门查询,点击次数,展示次数,点击率,排名` exports), **`robots.txt`**, **`llms.txt`**, and **CDN/server bot logs `.jsonl`**.
  - Parsing and re-evaluation execute 100% client-side with zero uploads, dynamically updating KPI cards, rank-bucket CTR baselines, opportunity/cannibalization/content-gap flags, `llms.txt` navigation hygiene checks, AI crawler policy audits, and bot-log mismatch matrices while preserving Audit Integrity Guard invariants.
  - Added **Download Sample CSV / 下载示例 CSV** and **Reset Sample Data / 恢复示例数据** controls.
- **Shared Browser-Safe Core Modules (`src/ledger/gsc-core.ts`, `src/audit/llms-core.ts`):**
  - Extracted zero-Node-dependency GSC CSV/ledger classification and `llms.txt` validation modules shared identically across CLI, tests, and browser bundles.
- **Open-Source Packaging & Governance (`package.json`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`):**
  - Configured `"exports"` (`"."`, `"./audit"`, `"./geo"`, `"./ledger"`, `"./experiments"`, `"./types"`) and `"files"` (`["bin/", "dist/", "SKILL.md", "README.md", "README.zh-CN.md", "LICENSE"]`), and separated test compilation into `tsconfig.test.json` (`dist-tests/`) so `npm pack` contains only runtime artifacts.
  - Added `CONTRIBUTING.md`, `SECURITY.md`, and YAML issue templates (`crawler-rule-update.yml`, `bug-report.yml`, `config.yml`).

### Changed
- **Investigative Newsroom & Editorial Ledger Visual Identity (`src/demo/dashboard-html.ts`, `src/web/charts.ts`, `src/web/i18n.ts`):**
  - Redesigned the dashboard around a warm newsprint canvas (`#F8F7F4`), crisp ink (`#14181F`), editorial vermilion accent (`#C2410C`), teal evidence highlight (`#0F766E`), serif display masthead with hairline double-rule, and tabular monospace figures.
  - Removed developer/demo header clutter (`Seed ...`, `演示种子`, `Zero external CDN`) while maintaining full EN/ZH bilingual parity (`?lang=en|zh`) and WCAG AA contrast.

## [1.1.0] - 2026-12-14

### Added
- **Query Fan-Out & `Found-in` (Retrieved-but-Uncited) Tracking (`src/geo/state-machine.ts`, `src/geo/replay.ts`):**
  - Records `fanOutQueries[]` and `retrievedUrls[]` across offline replay and BYOK probe adapters.
  - Distinguishes `Retrieved` (`Found-in` — retrieved in grounding/search snippets without a citation URL) from `Mentioned`, `Cited`, and `ClaimSupported`, surfacing `FoundInRate` with explicit numerators/denominators alongside `MentionRate`, `CitationRate`, and `ClaimSupportRate`.
  - Preserves Audit Integrity Guard invariants: `Blocked`, `Excluded`, and `Unknown` runs are never counted as `Retrieved` (`Found-in`).
- **AI Bot Server/CDN Log Analyzer (`src/geo/bot-logs.ts`, `geo bot-logs` CLI & `geo_bot_logs_analyze` MCP tool):**
  - Added `geo bot-logs --robots <robots.txt> --logs <access.jsonl> [--fail-on-mismatch] [--json]` comparing RFC 9309 `robots.txt` policies against actual HTTP access logs across `OAI-SearchBot`, `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Googlebot`, and user-triggered fetchers.
  - Flags `DISALLOWED_BOT_SERVED_200` (disallowed bot still getting HTTP 200) and `ALLOWED_BOT_WAF_BLOCKED` (allowed bot blocked by WAF 403/429), with explicit spoofable-UA / ASN verification disclaimers and deterministic synthetic CDN logs in the demo bundle.
- **`llms.txt` Navigation Hygiene Validator (`src/audit/html-contract.ts`):**
  - Extended `auditPages` to validate optional `llms.txt` in `dist/` — verifying every linked URL (absolute or root-relative markdown link) exists in built `dist/`, is not `noindex`, and matches the page's `<link rel="canonical">` URL (`llmsTxtReport`), explicitly labeled as navigation hygiene rather than an AI citation guarantee.
- **Full ZH/EN Bilingual Interactive Dashboard (`src/web/i18n.ts`, `src/web/main.ts`, `src/web/charts.ts`, `docs/index.html`):**
  - Added `中文 / EN` toggle in the top header and `?lang=zh|en` URL query persistence.
  - Translated all 4 tabs, KPIs, Audit Integrity Guard banner, table headers, state labels, provenance inspector, Bot Log & `llms.txt` widgets, SVG charts/tooltips, and Experiment Timeline labels across EN and ZH.
- **Competitive Capabilities Fused vs Intentionally Excluded Documentation:**
  - Added explicit attribution tables to `README.md`, `README.zh-CN.md`, `docs/COMPETITIVE_LANDSCAPE.md`, and `docs/PROJECT_STORY.md`.

## [1.0.0] - 2026-12-14

### Added
- **Tri-Label GEO Evidence State Machine & Audit Integrity Guard (`src/geo/`):**
  - Tracks `(prompt_id, engine, run_idx, page_version_sha)` across `NotMentioned / Mentioned / Cited × ClaimSupported / Contradicted / Unverified / Stale` with SHA-256 `claim_hash` and `evidence_snapshot_sha256` provenance (no fake `0–100` composite score).
  - Parses RFC 9309 `robots.txt` for search, training, and user-triggered AI crawlers (`Googlebot`, `Google-Extended`, `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, `ClaudeBot`, `Claude-User`), ensuring `Blocked`, `Excluded`, and `Unknown` states never coerce into `Pass`.
  - Supports deterministic offline replay (`--answers`) and BYOK probe adapters enforcing `repeat_n >= 3`.
- **Dual-Phase Page Contract Gate & 301 Migration Auditor (`src/audit/`):**
  - Generalized static build HTML auditor parameterized by `--origin` checking canonicals, bidirectional `hreflang`, JSON-LD `@graph`, 60-column SEO title visual width (`CJK=2, ASCII=1`), `noindex` sitemap exclusion, SSR body readability, intrinsic OG image byte sizes, and `robots.txt`/`llms.txt` consistency.
  - Machine-readable 301/308 migration CSV auditor detecting redirect chains, cycles, canonical conflicts, homepage dumps, and live 1-hop replay `Mapping Coverage`.
- **Append-Only Local GSC & GenAI Ledger (`src/ledger/`):**
  - Fail-closed JSONL snapshot store with `date|page|query` deduplication and segregated Dec 2026 GenAI API aggregates (`positionAvailable: false`, `queryBreakdownAvailable: false`).
  - Site-calibrated rank-bucket median CTR baselines, `sprint`/`low-ctr`/`cannibalization`/`declining`/`new`/`gap`/`linkOpp` flags, hard answerability gate rejecting metadata keyword stuffing, 3-Question Answerability Gate, and `Useful Page Rate`.
- **Frozen-Timeline SEO Experiment & Triage Engine (`src/experiments/`):**
  - Canonical SHA-256 protocol freeze, Sample Ratio Mismatch (`chiSquareSrmTest`, `alpha = 0.001`) and version-consistency gates blocking premature/skewed uplift, 4 staggered timestamps (`deployed_at → crawled_at → indexed_at → observed_at`), explicit contamination marking, CUPED variance reduction, and strict 6-layer incident triage + idempotent indexing queue.
- **CLI, Read-Only MCP & Interactive 4-Tab Demo Dashboard (`bin/seo-geo-ledger.mjs`, `src/cli/`, `docs/index.html`):**
  - Exposes `audit-pages`, `ledger ingest`, `ledger report`, `geo eval`, `geo robots`, `exp check`, `exp triage`, `build-demo`, and `--mcp`.
  - Ships standalone zero-CDN synthetic 4-tab dashboard (`Seed = 20261214`, 48 bilingual docs pages, 180 GSC queries, 36 GEO runs across `N=3` trials, 2 experiments, 1 incident triage packet).
