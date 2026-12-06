# Security

> **Purpose:** Document AI Scam Shield's stateless security model, secret isolation, HTTP security headers, and planned hardening controls.

## Stateless Design & Data Minimization

- No database, no user accounts, and no server-side persistence of submitted messages, links, or emails.
- No `NEXT_PUBLIC_` environment variables are used for any API key or secret.
- Health reporting (`GET /api/health`) returns only boolean configuration status flags (`jarvis`, `safeBrowsing`, `gemini`) and never exposes key values or key prefixes, with `Cache-Control: no-store`.

## Environment Validation

- All runtime configuration is validated server-side via Zod in `src/config/env.ts`.
- Missing external API keys result in an explicit `"not configured"` state rather than crashing builds or leaking errors.

## HTTP Security Headers

Configured globally in `next.config.ts` with `poweredByHeader: false`:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `Content-Security-Policy`: baseline policy setting `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`, and `form-action 'self'`.

> **Hardening Phase Note:** A strict nonce-based `script-src` Content-Security-Policy (via middleware/proxy per request) will replace the baseline static CSP in a later hardening phase.

## Secret Scanning & Supply Chain

- `.gitignore` excludes `.env*` except `.env.example`.
- GitHub Actions CI runs `gitleaks` secret scanning and informational `npm audit --audit-level=high`.

## Input Limits & PII Redaction

- Input size and URL counts are bounded via `MAX_INPUT_CHARS` and `MAX_URLS`.
- PII redaction prior to external LLM requests will be detailed in a later phase.
