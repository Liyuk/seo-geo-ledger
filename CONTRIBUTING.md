# Contributing to `seo-geo-ledger`

Thank you for helping improve `seo-geo-ledger`. This project is an evidence-first SEO and GEO engineering ledger built with Node 24, strict TypeScript, zero runtime dependencies, and a 100% browser-local interactive dashboard.

## Engineering & Integrity Invariants

All contributions must preserve the invariants defined in [`AGENTS.md`](AGENTS.md) and [`SKILL.md`](SKILL.md):

1. **No Composite `0–100` Vanity Scores:** Never collapse `MentionRate`, `FoundInRate`, `CitationRate`, `ClaimSupportRate`, `GhostCitationRate`, and `Blocked/Unknown` coverage into a single `0–100` score. Always keep explicit numerators, denominators, and SHA-256 provenance.
2. **Audit Integrity Guard:** `Blocked` (HTTP 403/429/WAF), `Excluded` (RFC 9309 `robots.txt` disallow), and `Unknown` (timeout/5xx/missing payload) must never coerce into `Pass`, `Retrieved` (`Found-in`), or `0`.
3. **Fail-Closed Privacy Boundary:** Local GSC/GenAI ledgers must remain in git-ignored paths (default `.seo-geo-ledger/`) and never write into `dist/`, `docs/`, `public/`, or tracked source directories. Browser CSV/log imports must execute 100% client-side with zero network uploads.
4. **Statistical & Triage Rigor:** Sample Ratio Mismatch (`chiSquareSrmTest`, `alpha = 0.001`) and version-consistency gates run *before* uplift or CUPED calculations. Contaminated rows remain marked, never silently deleted.
5. **Read-Only Analytical Boundary:** CLI, MCP, and dashboard tools report evidence and queues; they must never autonomously rewrite content or flip publication flags.

## Local Development Setup

Requires **Node `>= 24.0.0`** (pinned at `24.18.0` in [`.node-version`](.node-version)).

```bash
git clone https://github.com/Liyuk/seo-geo-ledger.git
cd seo-geo-ledger
npm ci
```

### Repository Layout

- `src/audit/` — Dual-phase HTML page contract gate, `llms.txt` navigation hygiene validator (`llms-core.ts`), OG image byte reader, and 301/308 migration auditor.
- `src/geo/` — RFC 9309 AI/search crawler policy evaluator (`robots.ts`), CDN/server bot-log analyzer (`bot-logs.ts`), Tri-Label GEO state machine (`state-machine.ts`), and replay/BYOK adapters (`replay.ts`).
- `src/ledger/` — Pure browser-safe GSC CSV parser & classification engine (`gsc-core.ts`) and append-only JSONL store (`store.ts`).
- `src/experiments/` — Frozen-timeline SRM chi-square, CUPED, and 6-layer incident triage engine.
- `src/shared/` — Domain types (`types.ts`) and shared client-side import/re-evaluation logic (`browser-import.ts`).
- `src/web/` & `src/demo/` — Bilingual (`?lang=en|zh`) zero-CDN dashboard UI and deterministic synthetic dataset generator (`Seed = 20261214`).
- `tests/` — `node --test` unit and integration suites.

### Verification Before Opening a PR

Run the full verification suite locally before submitting a pull request:

```bash
npm run typecheck
npm test
npm run build:demo
npm pack --dry-run
```

If you modify browser UI (`src/web/`, `src/demo/dashboard-html.ts`) or `src/shared/browser-import.ts`:
- Serve `docs/` locally (`python3 -m http.server 8080 --directory docs`) and verify both `?lang=en` and `?lang=zh` render cleanly without console errors.
- Confirm `npm pack --dry-run` contains only runtime package artifacts (`bin/`, `dist/`, `SKILL.md`, `README.md`, `README.zh-CN.md`, `LICENSE`) and zero test files (`dist-tests/`) or screenshots.
- Keep `src/ledger/gsc-core.ts`, `src/audit/llms-core.ts`, `src/geo/robots.ts`, `src/geo/bot-logs.ts`, and `src/shared/browser-import.ts` free of `node:*` imports so `tsconfig.web.json` compiles cleanly for the browser.

## Crawler Rule & Header Updates

To propose new AI crawler User-Agents, RFC 9309 matching edge cases, or Search Console CSV header aliases:
1. Open a [Crawler Rule Update](.github/ISSUE_TEMPLATE/crawler-rule-update.yml) issue with official operator documentation.
2. Add focused unit tests in `tests/geo.test.ts` or `tests/browser-import.test.ts` covering both `robots.txt` evaluation and `geo bot-logs` matching.
