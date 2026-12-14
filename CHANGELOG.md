# Changelog

All notable changes to `seo-geo-ledger` are documented in this file.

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
