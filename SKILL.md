---
name: seo-geo-ledger
description: Use when auditing static HTML page contracts, 301 migration maps, append-only GSC & GenAI demand ledgers, frozen-timeline SEO experiments (SRM/CUPED), traffic incident triage packets, or Tri-Label GEO Evidence replay without fake 0-100 scores.
---

# `seo-geo-ledger` Skill

An evidence-first CLI and read-only MCP workflow for technical SEO, demand governance, frozen-timeline experimentation, and replayable GEO claim-support auditing.

## Hard Non-Goals (Do Not Violate)

1. Never output or invent a composite `0–100` "GEO Score" or "SEO Health Score".
2. Never coerce `robots.txt`-excluded, WAF-blocked (403/429), or unreachable (`5xx`/timeout) URLs into `Pass` or `0`.
3. Never treat `acknowledged` (e.g., IndexNow 202) as `indexed`.
4. Never compute or report experiment uplift/CUPED if Sample Ratio Mismatch (`p < 0.001`) or version consistency fails.
5. Never ingest or write raw GSC query data inside tracked or public build paths (`dist/`, `docs/`, `public/`).
6. Never rewrite article prose or flip publication flags (`draft: false`, `translationStatus: reviewed`) from ledger output without explicit human review.

## Core Commands

```bash
# 1. Dual-phase static build Page Contract & 301 Migration check
npx seo-geo-ledger audit-pages --dist dist --origin https://example.com --migrations migrations.csv --json

# 2. Append-only GSC & segregated GenAI ingestion (stored in git-ignored .seo-geo-ledger/)
npx seo-geo-ledger ledger ingest --csv Queries.csv --date 2026-12-14
npx seo-geo-ledger ledger ingest --genai-json genai-aggregate.json
npx seo-geo-ledger ledger report --dist dist --origin https://example.com --out .seo-geo-ledger/weekly.md

# 3. Tri-Label GEO Evidence State Machine, RFC 9309 Crawler Audit & CDN Bot Log Analyzer
npx seo-geo-ledger geo robots --robots dist/robots.txt --url /docs/rate-limits/
npx seo-geo-ledger geo bot-logs --robots dist/robots.txt --logs access.jsonl --json
npx seo-geo-ledger geo eval --answers replay-answers.json --pages source-pages.json --robots dist/robots.txt --min-runs 3 --json

# 4. Frozen-Timeline Experiment SRM/CUPED Gate & Incident Triage
npx seo-geo-ledger exp check --spec exp-spec.json --observations exp-obs.json --events contam.json --json
npx seo-geo-ledger exp triage --packet incident-input.json --json

# 5. Start read-only MCP stdio server
npx seo-geo-ledger --mcp
```

## Read-Only MCP Tools

When running `--mcp`, six read-only tools are exposed:
- `geo_eval_summary`
- `geo_robots_check`
- `geo_bot_logs_analyze`
- `audit_pages_summary`
- `ledger_opportunity_summary`
- `experiment_gate_check`

Review findings with the human owner and apply changes to source templates, `robots.txt`, migration tables, or page claims deliberately.
