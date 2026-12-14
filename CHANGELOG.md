# Changelog

All notable changes to `seo-geo-ledger` are documented in this file.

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
