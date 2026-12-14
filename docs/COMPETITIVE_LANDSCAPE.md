# Competitive Landscape & Architecture Thesis: `seo-geo-ledger`

> **Verified Date:** 2026-12-14  
> **Adapted From:** Pre-build research on `liyuk.github.io` essays & production scripts (`src/content/writing/2026/08/seo-*-*/zh.md`, `scripts/seo-*.mjs`, `scripts/audit-seo.mjs`)  
> **Repository Slug:** `Liyuk/seo-geo-ledger` (renamed from initial working title `geo-seo-kit` after verifying exact GitHub collision with `ParaProServices/geo-seo-kit`)

---

## 1. Source Thesis & Explicit Non-Goals

Across five August 2026 engineering essays (`seo-to-geo-engineering`, `seo-technical-system`, `seo-content-engineering`, `seo-indexing-recovery`, `seo-experiments`) and production scripts in `liyuk.github.io`, `seo-geo-ledger` implements an anti-hype engineering workflow for search and generative-answer systems:

### Core Architectural Thesis

1. **Tri-Label Evidence State Machine over Black-Box "GEO Visibility Scores"**
   - Being mentioned, being cited, and having the cited source span actually support the generated answer claim are **three independent events**. Treating them as one composite `0–100` score hides failure modes (e.g., an AI answer mentions a brand, links the homepage, and prescribes deprecated configuration steps).
   - `seo-geo-ledger` replaces composite scores with a deterministic **Tri-Label Evidence State Machine**:
     `NotMentioned | Mentioned | Cited` × `ClaimSupported | Contradicted | Unverified | Stale | NotApplicable`, binding immutable provenance (`prompt_id`, `engine`, `run_idx`, `page_version_sha`, `claim_hash`, `evidence_snapshot_sha256`, `error_type`) and routing failures to a human `revisionQueue`.
   - Primary diagnostic metrics are reported with explicit numerators and denominators: `MentionRate`, `CitationRate`, `ClaimSupportRate`, `CitedSupportRate`, and `GhostCitationRate`.
   - **Audit Integrity Guard & Crawler Policy Separation:** Parses RFC 9309 `robots.txt` separating search crawlers (`Googlebot`, `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`), training crawlers (`Google-Extended`, `GPTBot`, `ClaudeBot`), and user-triggered fetchers (`ChatGPT-User`, `Perplexity-User`, `Claude-User`), explicitly labeling UA checks as policy smoke checks only. Blocked (`403`/`429`), `robots`-excluded, or unreachable (`5xx`/timeout) pages remain `Blocked`/`Excluded`/`Unknown` and can **never** be coerced into `Pass` or `0`.
   - **Segregated Platform Aggregates:** Following Google's December 1–9, 2026 Search Console API update for AI Overviews / AI Mode / Discover, `seo-geo-ledger` stores GenAI aggregate surfaces in a strictly isolated ledger table that exposes `positionAvailable: false` and `queryBreakdownAvailable: false` instead of fabricating numeric ranks.

2. **Frozen-Timeline Experimentation & Incident Triage**
   - Search changes carry **four staggered timestamps** (`deployed_at` → `crawled_at` → `indexed_at` → `observed_at`). Confusing deployment with search processing produces false negatives and premature rollbacks.
   - `seo-geo-ledger` freezes pre-launch protocol specs with canonical SHA-256, runs **Sample Ratio Mismatch (SRM chi-square test)** and **version-consistency checks** *before* allowing uplift or CUPED calculations, preserves marked contamination rows without deleting them, and restricts verdicts to `Adopt | Extend | Rollback | Refuted | BlockedBySRM`.
   - **Incident triage follows strict causation order:** Deployments/Config → 5xx/DNS/CDN → Robots/Canonical/Sitemap → Crawl & Index → Traffic Slices → Search Status as background only, preserving `"checked_unchanged"` negative evidence alongside an idempotent indexing queue (`acknowledged !== indexed`).

3. **Dual-Phase Page Contract Gate & Append-Only Demand Ledger**
   - **Page Contract & 301 Migrations (`src/audit/`):** Generalized static HTML validation across any origin (`--origin`) enforcing single canonical URLs, bidirectional `hreflang`, JSON-LD `@graph` completeness, 60-column SEO title budget (`CJK=2, ASCII=1`), `noindex` sitemap exclusion, SSR body readability (catching empty JS shells and soft 404s), intrinsic OG image byte dimensions, and 301/308 migration CSV completeness/chain/cycle/canonical checks (`Mapping Coverage`).
   - **Append-Only Local GSC & GenAI Ledger (`src/ledger/`):** Fail-closed privacy boundary preventing GSC data from entering tracked or public build paths (`dist/`, `docs/`, `public/`), deduplicating `date|page|query` snapshots (latest wins), computing site-calibrated rank-bucket median CTRs, flagging `sprint`/`low-ctr`/`cannibalization`/`declining`/`new`/`gap`/`linkOpp`, enforcing the **hard answerability gate** (meta keywords alone never qualify a page), and gating new page creation behind the **3-Question Answerability Gate** and `Useful Page Rate`.

### Explicit Non-Goals

- **NO composite `0–100` "GEO Score" or "Citability Score".**
- **NO autonomous AI content mill, programmatic SEO fan-out generator, or auto-CMS publisher.**
- **NO treating `llms.txt` or special AI schema as a citation switch.**
- **NO single-run causal attribution** without repeat runs (`N >= 3`), frozen timelines, SRM gates, and contamination logging.
- **NO hosted SaaS lock-in, agency CRM, or client proposal PDF upsell funnel.**
- **NO silent coercion of `Blocked`, `Excluded`, or `Unknown` states into `Pass` or `0`.**

---

## 2. Competitor Comparison Matrix (Verified 2026-12-14)

All GitHub metrics below were verified via `gh api` on `2026-12-14`; commercial pricing and product limits were verified from vendor pricing pages and dated December 2026 audits.

| Name & URL | License / Pricing | Verified 2026-12 Stars / Traction | Core Positioning | Architecture & Deployment Friction | Privacy / Data Boundary | AI / GEO Integration | Real Strengths | Real Limitations |
|---|---|---|---|---|---|---|---|---|
| **geo-seo-claude**<br>[github.com/zubair-trabzada/geo-seo-claude](https://github.com/zubair-trabzada/geo-seo-claude) | MIT / Free (monetizes via Skool agency community) | **12,306★**<br>Python · Pushed `2026-12-14` | GEO-first Claude Code skill suite with composite 0–100 scoring, client proposals & PDF reports | Low for Claude Code users; `SKILL.md` + 5 subagents + Python PDF scripts | Local agent execution; URLs fetched locally, analysis routed via Claude Code session | Citability (25%), brand authority (20%), E-E-A-T (20%), technical (15%), schema (10%), platforms (10%); `llms.txt` gen | Huge community reach; fast audit + slick client-ready PDF deliverables | **Black-box 0–100 score**; benchmarked in `agent-skills-hub` (`2026-11-11`) finding `12/16` planted bugs with **2 false claims** (skipped `robots.txt`-blocked pages yet hallucinated missing author/schema); no GSC ledger, no replay history, no experiment timelines |
| **Elmo**<br>[github.com/elmohq/elmo](https://github.com/elmohq/elmo) | MIT (open core) / Paid **Elmo Cloud** | **869★**<br>TypeScript · Pushed `2026-12-11` | Open-source AEO & GEO visibility tracker with transparent code-auditable metrics | Medium-high: Docker Compose + PostgreSQL + workers + browser scrapers & LLM keys | Self-hosted Postgres stores prompts, answers, citations, and fan-out queries | Scrapes ChatGPT, Google AI Mode/AIO, Gemini, Bing AI Mode; APIs for Claude, Perplexity, Grok; Jev judge | Every metric is re-derivable from raw stored Postgres answers; tracks fan-out & citation categories; REST + MCP | Heavy runtime footprint (Docker + Postgres + scrapers); lacks `page_version` SHA pinning, human claim-support state machine, build-time HTML contracts, or GSC/experiment timelines |
| **searchstack-aeo**<br>[github.com/alexpospekhov/searchstack-aeo](https://github.com/alexpospekhov/searchstack-aeo) | MIT / Free CLI (BYOK; DataForSEO ~$50 setup) | **115★**<br>Python · Pushed `2026-12-06` | All-in-one Python CLI combining GSC, technical SEO, backlinks, and LLM monitoring | Low: `pip install searchstack` + TOML config; cron-ready snapshots | Local snapshots & TOML credentials; outbound APIs or local Ollama | Checks citations across ChatGPT, Perplexity, Claude, Gemini, Grok, Ollama; DataForSEO AIO; `llms.txt` | Bridges classic SEO and multi-LLM checks in one cron-friendly CLI; supports local Ollama | Treats one-shot API citation checks (`CITED` vs `not cited`) as ground truth; relies heavily on DataForSEO; no claim-vs-source-span verification, no build contract CI gate, no SRM/CUPED rigor |
| **Unlighthouse**<br>[github.com/harlan-zw/unlighthouse](https://github.com/harlan-zw/unlighthouse) | MIT / Free OSS | **4,996★**<br>JavaScript · Pushed `2026-12-14` | Whole-site Google Lighthouse scanner with template sampling and modern UI | Low: `npx unlighthouse --site <url>` (requires Node `>=22.18` & Chromium) | Runs locally or in CI; saves artifacts in `.unlighthouse/` | **None** — pure Lighthouse Performance, Accessibility, Best Practices, classic SEO | Fast parallel whole-site Lighthouse runner; ideal for template performance regressions | Zero GEO/AI crawler checks, zero JSON-LD `@graph` / bidirectional `hreflang` checks, zero GSC ledger, zero experiment timelines; Chromium-heavy |
| **Profound**<br>[tryprofound.com](https://www.tryprofound.com/) | Commercial SaaS / **Custom Enterprise only** ($36k–$100k+/yr) | **$1.8B valuation**<br>($180M Series D Sep 2026) | Enterprise AI visibility intelligence, Prompt Volumes & "AI Marketer" agents | High procurement friction: demo-gated Enterprise contracts only | Multi-tenant SaaS cloud (SOC 2 Type II, SSO/SAML) | Tracks 10–11 engines; URL-level citations; Agent Analytics; hosted MCP | Deepest commercial URL-level citation dataset, Prompt Volumes, 150+ regions, CDN bot analytics | Prohibitive cost & demo gate; bundles AI content generation; black-box visibility scores without claim-support provenance or SEO experiment causality |
| **Peec AI**<br>[peec.ai](https://peec.ai/) | Commercial SaaS / **$95–$495/mo** + Enterprise | **4,000+ brands & agencies** claimed ($29M raised) | Self-serve AI search analytics for marketing teams with CDN log insights | Zero infra friction (SaaS); optional CDN log webhooks | Multi-tenant SaaS; SOC 2 Type II; API starts Pro ($245/mo); MCP on all plans | Up to 9–26 models; daily runs; 40+ AI bot `robots.txt` + CDN insights; limited fact-checks (5–25) | Transparent unit pricing; ships MCP on all plans; checks brand claims against supplied facts | Fact-checking capped at 5–25 prompts; lacks `page_version` SHA pinning, build-time Page Contract gate, GSC cannibalization matching, and SRM/CUPED experiment timelines |
| **Ahrefs Brand Radar**<br>[ahrefs.com/brand-radar](https://ahrefs.com/brand-radar) | Commercial SaaS / **$199/mo per index** or **$699/mo all** (+Core $129–$449/mo) | Incumbent SEO giant (**578M+ prompt index**) | Search-demand-weighted AI Share of Voice & competitor gap tracking | Zero infra friction (SaaS), complex credit math | Hosted SaaS; proprietary clickstream/PAA prompt index | 6 indexed engines + custom Claude checks; query fan-out & `Found in` retrieved-but-uncited pages | Transparent mention/citation/`Found in` counting rules; huge historical search-backed prompt dataset | High cost for custom daily tracking; monthly index refresh on 90-day window; no pre-deploy CI contract gate, no local GSC ledger, no claim-support state machine |
| **Screaming Frog SEO Spider**<br>[screamingfrog.co.uk/seo-spider](https://www.screamingfrog.co.uk/seo-spider/) | Commercial Desktop / Free ≤500 URLs; **$279 / £199 per user/yr** | Industry-standard technical SEO crawler (v25.0+) | Deep desktop crawler for technical SEO, JS rendering, redirects, schema & migrations | Desktop install; per-user annual license; bound by local RAM/SSD | **100% local execution**; optional API connectors | Custom JS/AI prompt extraction during crawls, semantic clustering, `llms.txt` checks, MCP wrapper | Gold-standard live crawl accuracy (status codes, redirect chains, canonicals, hreflang, crawl diffs) | Not a pre-deploy build-artifact gate; requires per-seat desktop licenses; zero AI answer replay, zero claim-support state machine, zero experiment timeline/SRM analysis |
| **`seo-geo-ledger`**<br>[github.com/Liyuk/seo-geo-ledger](https://github.com/Liyuk/seo-geo-ledger) | **MIT / Free OSS** (Node 24 + TypeScript, zero runtime deps) | First-principles build (`v1.0.0`) | Evidence-first local SEO & GEO engineering ledger connecting `dist/` contracts, GSC/GenAI ledgers, SRM experiments, and GEO replay | **Minimal:** Node 24 + TypeScript devDep only; zero Docker, zero Postgres, zero SaaS | **100% Local-First** with fail-closed privacy guard blocking `dist/`/`docs/` ledger writes | Tri-Label GEO Evidence State Machine (`NotMentioned/Mentioned/Cited × Supported/Contradicted/Unverified/Stale`), RFC 9309 10-bot audit, `N>=3` replay + BYOK adapters, read-only MCP | Eliminates black-box 0–100 scores; enforces Audit Integrity Guard (`Blocked`/`Unknown` never coerced to `Pass`); bridges static builds, GSC/GenAI ledgers, SRM/CUPED timelines & GEO replay | Not a hosted marketing SaaS, agency PDF funnel, 10M-URL desktop visual crawler, bulk AI article generator, or proprietary backlink/search-volume database |

---

## 3. Five Differentiators Implemented in `seo-geo-ledger`

1. **No Composite 0–100 Score — Tri-Label Evidence State Machine & Audit Integrity Guard (`src/geo/`):** Tracks `(prompt_id, engine, run_idx, page_version_sha)` across `NotMentioned / Mentioned / Cited × ClaimSupported / Contradicted / Unverified / Stale`, flags ghost citations, hashes source spans & snapshots with SHA-256, and enforces RFC 9309 `robots.txt` + HTTP 403/429/5xx guards so blocked/unknown targets never turn into `Pass`.
2. **Dual-Phase Page Contract Gate & 301 Migration Auditor (`src/audit/`):** Parameterized via `--origin` (zero hardcoded site URLs), checking single canonicals, bidirectional `hreflang`, JSON-LD `@graph`, 60-column `seoTitle` visual width (`CJK=2, ASCII=1`), `noindex`/sitemap boundaries, empty JS shell / soft-404 guards, intrinsic OG image byte sizes, and 301/308 migration chains, cycles, canonical conflicts, and `Mapping Coverage`.
3. **Append-Only Local GSC + Segregated GenAI Ledger (`src/ledger/`):** Fail-closed JSONL store deduplicating `date|page|query`, separating Google Dec 2026 GenAI API aggregates without fabricating rank positions, classifying `sprint`/`low-ctr`/`cannibalization`/`declining`/`new`/`gap`/`linkOpp`, rejecting meta-keyword stuffing, and enforcing the **3-Question Answerability Gate** + `Useful Page Rate`.
4. **Frozen-Timeline Experiment & Incident Triage Engine (`src/experiments/`):** Canonical SHA-256 protocol freeze, **SRM chi-square (`alpha = 0.001`)** & version-consistency gates run before CUPED, 4 staggered search timestamps (`deployed_at → crawled_at → indexed_at → observed_at`), explicit contamination marking without row deletion, bounded verdicts (`Adopt | Extend | Rollback | Refuted | BlockedBySRM`), and strict 6-layer incident triage preserving negative evidence.
5. **Stochasticity-Honest Replay & Bounded Read-Only MCP (`src/geo/replay.ts`, `src/cli/mcp.ts`):** Zero-API-key deterministic offline replay (`--answers`) alongside BYOK probe adapters enforcing `repeat_n >= 3` stability spreads, plus a strictly read-only stdio MCP server that never edits content or flips publication switches.

---

## 4. "Who Should NOT Use This" Honesty Mapping

1. **Non-technical marketing teams wanting a hosted SaaS dashboard & automated daily UI scraping:** Use **Peec AI**, **Otterly.AI**, **Profound**, or self-host **Elmo**.
2. **SEO agencies selling automated 0–100 PDF prospect audits & outreach funnels:** Use **geo-seo-claude** or **Semrush**; `seo-geo-ledger` refuses to output flattering vanity grades.
3. **Massive JS-heavy e-commerce catalogs (100k–10M+ URLs) needing a visual desktop crawl explorer:** Use **Screaming Frog SEO Spider**, **SiteOne Crawler**, or **Ahrefs Site Audit**.
4. **Teams looking for an automated AI content mill or programmatic SEO publisher:** `seo-geo-ledger` builds demand ledgers, answerability gates, and `Useful Page Rate` retirement queues — it never auto-generates or auto-publishes articles.
5. **Users needing backlink graphs or proprietary search-volume databases out of the box:** `seo-geo-ledger` analyzes your own static builds, logs, GSC/GenAI data, and BYOK/replay probes; **Ahrefs** and **Semrush** own third-party link/volume indexes.

---

## 5. Naming Collision Record (Verified 2026-12-14)

- **`geo-seo-kit` (Rejected):** Exact GitHub collision (`ParaProServices/geo-seo-kit`, pushed `2026-12-13`, MIT) plus 6+ similarly named `seo-geo-kit` skill packs.
- **`geo-ledger` / `geo-replay` (Rejected):** Collide with geospatial / GIS CRUD and trajectory visualization repositories.
- **`seo-geo-ledger` (Selected):** Zero exact collisions across GitHub, npm, and PyPI on `2026-12-14`; unambiguously pairs SEO + GEO while highlighting append-only provenance, GSC history, and experiment timelines.
