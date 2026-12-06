# Security

> **Purpose:** Document AI Scam Shield's threat model, stateless data minimization, SSRF avoidance, key isolation, rate limiting, logging policy, and HTTP security controls.

## Threat Model Summary

| Threat                                      | Mitigation                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Prompt Injection**                        | Caller-generated nonce delimiters (`<<<UNTRUSTED_{nonce}>>>`), neutralisation of `<<<`/`>>>` inside untrusted input, `INJ-PROMPT-OVERRIDE` rule + `"caution"` minimum floor, strict Zod `ModelOpinionSchema`, verbatim substring quote check, and floor/cap fusion guarantees (`fuse()`).                                                                                               |
| **SSRF (Server-Side Request Forgery)**      | The server **never fetches** user-submitted URLs. URLs are parsed structurally offline via `tldts` and checked only as data payloads against Google Safe Browsing (`threatMatches:find`).                                                                                                                                                                                               |
| **PII Leakage to LLMs or Logs**             | Raw text is redacted in `src/core/redact/` before prompt construction (`[PHONE_n]`, `[OTP_n]`, `[AADHAAR_n]`, `[PAN_n]`, `[CARD_n]`, `[ACCOUNT_n]`, `[EMAIL_USER_n]`, `[UPI_USER_n]`). `src/services/logger.ts` uses a strict field allowlist (`requestId`, `route`, `status`, `inputLength`, `level`, `ruleIds`, `providerStatuses`, `latencyMs`, `degraded`) and drops any other key. |
| **API Key Exposure**                        | Keys live only in server-side `src/config/env.ts` (never `NEXT_PUBLIC_`). All provider adapters send keys in HTTP headers (`Authorization: Bearer` or `x-goog-api-key`), never in URL query strings, error messages, or logs.                                                                                                                                                           |
| **Cross-Origin Abuse & Oversized Payloads** | `POST /api/analyze` checks `Content-Type: application/json`, caps request body bytes early (`413`), validates `Origin` against `Host` (`403` on mismatch; absent `Origin` allowed for CLI `curl`), and returns uniform `{ error: { code, message } }` JSON without stack traces.                                                                                                        |
| **URL Query Leakage**                       | `SafeBrowsingUrlReputation` checks `http`/`https` URLs only and strips query strings and fragments before sending to Google Safe Browsing (accepting a minor recall trade-off on query-keyed pages).                                                                                                                                                                                    |

## Rate Limiting Honesty

`src/services/rateLimit.ts` implements an in-memory fixed-window limiter keyed by `SHA-256(clientIp + ":" + RATE_LIMIT_SALT)` using the first `x-forwarded-for` entry. Raw client IPs are never stored or logged.

- **Limitation:** Because Vercel Serverless Functions scale across isolated instances without shared memory, an in-memory rate limiter is **per-instance and best-effort**. Vercel's platform firewall / WAF rules are the stronger production boundary.

## Stateless Design & HTTP Headers

- No database, no user accounts, and no persisted user inputs.
- `GET /api/health` and `POST /api/analyze` both emit `Cache-Control: no-store`.
- Global security headers in `next.config.ts` (`poweredByHeader: false`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`, and baseline `Content-Security-Policy` (`frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`, `form-action 'self'`).

> **Hardening Phase Note:** A strict nonce-based `script-src` Content-Security-Policy will replace the baseline static CSP in a later hardening phase.

## Secret Scanning & Supply Chain

- `.gitignore` excludes `.env*` except `.env.example`.
- GitHub Actions CI runs `gitleaks` secret scanning and informational `npm audit --audit-level=high`.
