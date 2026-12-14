# seo-geo-ledger

**Evidence-first SEO & GEO engineering ledger — build-time page contracts, append-only GSC & GenAI signals, frozen-timeline experiments, and replayable claim-support verification (zero black-box scores).**

[![CI](https://github.com/Liyuk/seo-geo-ledger/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/seo-geo-ledger/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[Live Interactive 4-Tab Demo (Seed = 20261214)](https://liyuk.github.io/seo-geo-ledger/) · [中文文档 (README.zh-CN.md)](README.zh-CN.md) · [Competitive Landscape](docs/COMPETITIVE_LANDSCAPE.md) · [Project Engineering Story (ZH)](docs/PROJECT_STORY.md)

---

## Why This Exists

Most search and generative-answer tooling splits into disconnected layers or hides broken evidence behind vanity numbers:

1. **Composite `0–100` "GEO Scores" hide failure modes.** Being mentioned, being cited with a URL, and having the cited passage actually support the answer claim are three separate events. Collapsing them hides answers that cite your URL while giving wrong troubleshooting steps, and benchmarked LLM audit skills have been caught skipping `robots.txt`-blocked pages while fabricating missing-schema passes.
2. **One-shot prompt checks mistake stochasticity for signal.** Calling ChatGPT or Perplexity once and printing `✅ CITED` confuses random LLM sampling variance and search crawl lag with real content uplift.
3. **Static site builds, GSC demand ledgers, and experiments live in separate silos.** Pre-deploy HTML contracts, append-only Search Console queries, December 2026 GenAI API aggregates (which omit rank position), and Sample Ratio Mismatch (SRM) gates need one local-first ledger that never leaks private query logs into `dist/`.

`seo-geo-ledger` connects all four layers in **Node 24 + strict TypeScript** with **zero runtime dependencies** and **zero external CDN dependencies**.

![GEO Evidence State Machine & Audit Integrity Guard Dashboard](docs/screenshots/hero.webp)

---

## Core Capabilities

### 1. Tri-Label GEO Evidence State Machine & Audit Integrity Guard (`src/geo/`)
- **No composite `0–100` score.** Reports explicit numerators and denominators for `MentionRate`, `CitationRate`, `ClaimSupportRate`, `CitedSupportRate`, and `GhostCitationRate` (links emitted without brand mention or claim support).
- Tracks every `(prompt_id, engine, run_idx, page_version_sha)` across:
  - **Coverage Guard:** `Checked | Blocked | Excluded | Unknown | NotApplicable`
  - **Presence:** `NotMentioned | Mentioned | Cited`
  - **Claim Verification:** `ClaimSupported | Contradicted | Unverified | Stale | NotApplicable`
- **Audit Integrity Guard:** Parses RFC 9309 `robots.txt` for `Googlebot`, `Google-Extended`, `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, `ClaudeBot`, and `Claude-User`. `Blocked` (403/429/WAF), `Excluded`, and `Unknown` states can **never** be coerced into `Pass` or `0`.
- **SHA-256 Provenance & Repeat-Run Stochasticity:** Pins `page_version_sha`, `claim_hash`, and `evidence_snapshot_sha256`; automatically marks observations `Stale` when the source page hash drifts; enforces `repeat_n >= 3` on BYOK adapters (`OpenAI`, `Perplexity`, `Anthropic`, `Gemini`, `Ollama`) and ships a deterministic offline replay runner (`--answers`).

### 2. Dual-Phase Page Contract Gate & 301 Migration Auditor (`src/audit/`)
- Parameterized via `--origin` (no hardcoded domains) for any static HTML build (`dist/`, `out/`, `public/`).
- Audits single self-canonical URLs, bidirectional `hreflang` reciprocity, JSON-LD `@graph` completeness, `60`-column SEO title visual width (`CJK = 2`, `ASCII = 1`), `noindex` sitemap exclusion, SSR body extractability (flagging empty JS shells and soft 404s), intrinsic OG image byte dimensions (`WebP/PNG/JPEG/GIF/SVG`), and `robots.txt` / optional `llms.txt` link validity.
- Audits 301/308 migration CSVs (`old_url, new_url, action, reason, canonical_target, owner, test_case, rollback_note`) for multi-hop chains, redirect cycles, canonical conflicts, homepage dump antipatterns, live 1-hop replay, and `Mapping Coverage`.

### 3. Append-Only Local GSC & Segregated GenAI Ledger (`src/ledger/`)
- **Fail-closed privacy boundary:** Refuses to store GSC snapshots inside tracked/build directories (`dist/`, `docs/`, `public/`, `content/`).
- Deduplicates append-only JSONL snapshots on `date|page|query` (latest wins) across bilingual EN/ZH GSC CSV exports and Search Analytics API JSON.
- **Segregated GenAI table:** Stores December 2026 Google Search Console GenAI aggregates (`ai-overviews`, `ai-mode`, `discover`) and Bing AI Performance grounding samples with `positionAvailable: false` and `queryBreakdownAvailable: false` (never fabricating rank `0`).
- Computes site-calibrated rank-bucket median CTR baselines, classifies `sprint` (pos 8–20), `low-ctr` (`< median/2`), `cannibalization`, `declining`, `new`, `Content Gaps`, and `Internal Link Opportunities`, rejects meta-keyword stuffing, and enforces an explicit **3-Question Answerability Gate** + `Useful Page Rate`.

![GSC & GenAI Opportunity Ledger Inspector](docs/screenshots/ledger-tab.webp)

### 4. Frozen-Timeline SEO Experiment & Incident Triage Engine (`src/experiments/`)
- Freezes pre-launch specs with canonical SHA-256 (`unit`, `splitKey`, `primaryMetric`, `guardrails`, `minWindowDays`, `minPostIndexDays`).
- Tracks all **4 staggered timestamps** (`deployed_at` → `crawled_at` → `indexed_at` → `observed_at`) to prevent crawl/index lag from causing false negatives.
- Runs **Sample Ratio Mismatch (Pearson $\chi^2$, $df=1$)** and **version-consistency checks** *before* unlocking uplift or CUPED variance reduction — failed SRM physically blocks uplift calculations (`BlockedBySRM`).
- Preserves marked contamination rows (`hotspot_page`, `cdn_split_leak`, `botFlagged`) without silent deletion, constrains verdicts to `Adopt | Extend | Rollback | Refuted | BlockedBySRM`, and generates strict 6-layer **Incident Triage Packets** preserving `"checked_unchanged"` negative evidence alongside an idempotent submission/indexing queue (`acknowledged !== indexed`).

![Frozen-Timeline SRM Gate & Incident Triage](docs/screenshots/experiment-timeline.webp)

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

Preview the deterministic 4-tab synthetic demo locally:

```bash
python3 -m http.server 8080 --directory docs
# Open http://localhost:8080/?tab=geo | ?tab=ledger | ?tab=contract | ?tab=experiments
```

---

## CLI & Read-Only MCP Usage

```bash
# Audit static build HTML contracts + 301 migration CSV
node bin/seo-geo-ledger.mjs audit-pages --dist dist --origin https://example.com --migrations migrations.csv --json

# Ingest Search Console CSV / API JSON / GenAI aggregate rows into git-ignored .seo-geo-ledger/
node bin/seo-geo-ledger.mjs ledger ingest --csv Queries.csv --date 2026-12-14
node bin/seo-geo-ledger.mjs ledger ingest --genai-json genai-aggregate.json
node bin/seo-geo-ledger.mjs ledger report --dist dist --origin https://example.com --out .seo-geo-ledger/weekly.md

# Audit robots.txt across 10 search/training/user AI crawlers & replay GEO observations
node bin/seo-geo-ledger.mjs geo robots --robots dist/robots.txt --url /docs/rate-limits/
node bin/seo-geo-ledger.mjs geo eval --answers replay.json --pages pages.json --robots dist/robots.txt --min-runs 3 --json

# Check frozen experiment protocol (SRM + crawl lag + CUPED) & incident triage packet
node bin/seo-geo-ledger.mjs exp check --spec spec.json --observations obs.json --events events.json --json
node bin/seo-geo-ledger.mjs exp triage --packet incident.json --json

# Start read-only JSON-RPC stdio MCP server
node bin/seo-geo-ledger.mjs --mcp
```

---

## Who Should NOT Use This

- **Marketing teams wanting a hosted SaaS UI & daily consumer browser scraping:** Use **Peec AI**, **Otterly.AI**, **Profound**, or self-host **Elmo**.
- **Agencies selling automated 0–100 PDF audit decks:** Use **geo-seo-claude** or **Semrush**; `seo-geo-ledger` deliberately refuses to emit vanity grades.
- **Enterprise 100k–10M+ URL visual site crawlers:** Use **Screaming Frog SEO Spider** or **SiteOne Crawler**.
- **Automated bulk AI article generators:** `seo-geo-ledger` builds demand ledgers, answerability gates, and retirement queues — it never auto-publishes content.
- **Third-party backlink & search-volume databases:** **Ahrefs** and **Semrush** own off-page link graphs.

See [docs/COMPETITIVE_LANDSCAPE.md](docs/COMPETITIVE_LANDSCAPE.md) for the full verified 2026-12 comparison matrix.

---

## License

MIT — see [LICENSE](LICENSE).
