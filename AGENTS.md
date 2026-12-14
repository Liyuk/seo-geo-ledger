# Repository Contract for People and Coding Agents (`seo-geo-ledger`)

This repository implements an evidence-first SEO & GEO engineering ledger in Node 24 + TypeScript with zero runtime dependencies.

## Engineering & Integrity Invariants

1. **No Composite `0–100` GEO Score:**
   - Never collapse `MentionRate`, `FoundInRate`, `CitationRate`, `ClaimSupportRate`, `GhostCitationRate`, and `Blocked/Unknown` coverage into a single `0–100` vanity grade.
   - All rates in `src/geo/state-machine.ts` must preserve explicit numerators, denominators, `fanOutQueries`, `page_version_sha`, `claim_hash`, and `evidence_snapshot_sha256`.

2. **Audit Integrity Guard (`src/geo/`):**
   - `Blocked` (HTTP 403/429/WAF), `Excluded` (RFC 9309 `robots.txt` disallow), and `Unknown` (timeout/5xx/missing key) must NEVER be coerced into `Pass`, `Retrieved` (`Found-in`), `ClaimSupported`, or `0` failure.
   - `geo robots` checks are labeled strictly as policy smoke tests; `geo bot-logs` cross-checks `robots.txt` against HTTP access logs and warns that unverified UA strings are spoofable without ASN/rDNS verification.
   - Live LLM probes require `repeat_n >= 3` per fixed condition (`query_set_version × model_version × locale × region`).
   - Optional `llms.txt` validation (`src/audit/html-contract.ts`) is strictly a navigation hygiene check (`dist/` existence, non-`noindex`, canonical match), never a citation guarantee.

3. **Fail-Closed Privacy Boundary (`src/ledger/`):**
   - Append-only JSONL GSC/GenAI ledgers must live in a git-ignored workspace path (default `.seo-geo-ledger/`), NEVER inside `dist/`, `docs/`, `public/`, or tracked source directories.
   - Segregated GenAI aggregate rows (`ai-overviews`, `ai-mode`, `discover`, `bing-ai-performance`) keep `positionAvailable: false` and `queryBreakdownAvailable: false`; never fabricate rank `0` or numeric positions.
   - Metadata `keywords` alone NEVER satisfy the hard answerability gate (`src/ledger/keywords.ts`).

4. **Frozen-Timeline Experiments & Incident Triage (`src/experiments/`):**
   - Freeze protocol spec with canonical SHA-256 before readout.
   - Sample Ratio Mismatch (`chiSquareSrmTest`, `alpha = 0.001`) and version-consistency gates run BEFORE uplift/CUPED; failed SRM physically blocks uplift reporting.
   - Contaminated rows remain explicitly marked (`contaminatedEventId` / `botFlagged`) and are never silently deleted.
   - Incident triage preserves negative `"checked_unchanged"` evidence across layers 1–5 before referencing public Search Status as background context only.

5. **Read-Only Agent & MCP Boundary (`src/cli/mcp.ts`):**
   - The CLI/MCP server is read-only and analytical. Agents using `seo-geo-ledger` must NEVER autonomously rewrite user content, publish drafts (`draft: false`), or approve reviewed translations (`translationStatus: reviewed`) without explicit human confirmation.

## Verification Commands

- `npm run typecheck` — strict `tsc --noEmit` across Node backend and browser TypeScript targets.
- `npm test` — compiles TypeScript and runs `node --test dist/tests/*.test.js`.
- `npm run build:demo` — builds standalone synthetic interactive 4-tab dashboard into `docs/` (`Seed = 20261214`).
