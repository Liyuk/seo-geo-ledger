# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.2.x` | Yes |
| `< 1.2.0` | Upgrade to `1.2.0` |

## Security & Privacy Architecture

`seo-geo-ledger` is designed as a zero-runtime-dependency, local-first engineering tool:

- **Browser-Local File Dropzone (`docs/`):** All `Queries.csv`, `robots.txt`, `llms.txt`, and `bot-logs.jsonl` parsing in the interactive web dashboard runs 100% client-side in browser memory (`File.text()`). Zero data is uploaded to any server or third-party analytics endpoint.
- **Fail-Closed Local Storage (`src/ledger/store.ts`):** CLI ledger ingestion enforces `assertSafeLedgerDir`, refusing to write raw Search Console snapshots into `dist/`, `docs/`, `public/`, `build/`, `out/`, or `content/`.
- **Read-Only MCP & CLI Boundary (`src/cli/mcp.ts`):** The stdio MCP server exposes six read-only analytical tools and rejects mutating or unknown tool requests.
- **BYOK Credentials:** Live probe adapters read API keys strictly from process environment variables and never write credentials into generated reports or `docs/`.
- **Bot Log Spoofing Notice:** `geo bot-logs` evaluates HTTP access logs against RFC 9309 `robots.txt` rules and explicitly warns that unverified `User-Agent` headers are spoofable unless corroborated by official ASN/IP ranges or reverse DNS.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities, credential leaks, or XSS/injection bugs in the HTML parser or dashboard renderer.

Instead, report privately via [GitHub Security Advisories](https://github.com/Liyuk/seo-geo-ledger/security/advisories/new) with:
- Affected version (`seo-geo-ledger --help` / `package.json`) and Node.js version
- Minimal reproduction input (redacted of any private Search Console URLs or server IPs)
- Expected vs. actual behavior and potential impact

Reports are acknowledged within 72 hours. Once verified, a fix and release advisory will be coordinated before public disclosure.

## Out of Scope

- Intentional defect fixtures in the deterministic synthetic dataset (`Seed = 20261214`, `docs.acme-cloud.example`).
- Upstream vulnerabilities in third-party LLM provider APIs used via BYOK adapters.
