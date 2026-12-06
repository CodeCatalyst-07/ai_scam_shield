# Security

> **Purpose:** Document AI Scam Shield's threat model, stateless data minimization, SSRF avoidance, key isolation, CSP & HTTP security headers, abuse-case coverage, and accepted dependency notes.

## Threat Model Summary

| Threat                                      | Mitigation                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Prompt Injection**                        | Caller-generated nonce delimiters (`<<<UNTRUSTED_{nonce}>>>`), neutralisation of `<<<`/`>>>` inside untrusted input, `INJ-PROMPT-OVERRIDE` rule + `"caution"` minimum floor, strict Zod `ModelOpinionSchema`, verbatim substring quote check, certainty-word filtering, and floor/cap fusion guarantees (`fuse()`). Verified offline against 26 adversarial payloads (`tests/unit/services/injection.test.ts`). |
| **SSRF (Server-Side Request Forgery)**      | The server **never fetches** user-submitted URLs. URLs are parsed structurally offline via `tldts` and checked only as data payloads against Google Safe Browsing (`threatMatches:find`).                                                                                                                                                                                                                       |
| **PII Leakage to LLMs or Logs**             | Raw text is redacted in `src/core/redact/` before prompt construction (`[PHONE_n]`, `[OTP_n]`, `[AADHAAR_n]`, `[PAN_n]`, `[CARD_n]`, `[ACCOUNT_n]`, `[EMAIL_USER_n]`, `[UPI_USER_n]`). `src/services/logger.ts` uses a strict field allowlist (`requestId`, `route`, `status`, `inputLength`, `level`, `ruleIds`, `providerStatuses`, `latencyMs`, `degraded`) and drops any other key.                         |
| **API Key Exposure**                        | Keys live only in server-side `src/config/env.ts` (never `NEXT_PUBLIC_`). All provider adapters send keys in HTTP headers (`Authorization: Bearer` or `x-goog-api-key`), never in URL query strings, error messages, or logs.                                                                                                                                                                                   |
| **Cross-Origin Abuse & Oversized Payloads** | `POST /api/analyze` checks `Content-Type: application/json`, caps request body bytes early (`413`), validates `Origin` and `Referer` against `Host` (`403` on mismatch; absent `Origin` + `Referer` allowed for CLI `curl`), and returns uniform `{ error: { code, message } }` JSON without stack traces.                                                                                                      |
| **URL Query Leakage**                       | `SafeBrowsingUrlReputation` checks `http`/`https` URLs only and strips query strings and fragments before sending to Google Safe Browsing (accepting a minor recall trade-off on query-keyed pages).                                                                                                                                                                                                            |

## Rate Limiting Honesty

`src/services/rateLimit.ts` implements an in-memory fixed-window limiter keyed by `SHA-256(clientIp + ":" + RATE_LIMIT_SALT)` using the first `x-forwarded-for` entry, capped at `DEFAULT_MAX_ENTRIES = 5,000` buckets with expired-window and LRU-order eviction so memory stays bounded under distributed IP floods. Raw client IPs are never stored or logged.

- **Limitation:** Because Vercel Serverless Functions scale across isolated instances without shared memory, an in-memory rate limiter is **per-instance and best-effort**. Vercel's platform firewall / WAF rules are the stronger production boundary.

## Content Security Policy & HTTP Security Headers

### Nonce CSP vs. `cacheComponents: true` Trade-Off (Measured)

We tested a per-request nonce CSP in `src/proxy.ts` (`script-src 'self' 'nonce-...' 'strict-dynamic'`) paired with `connection()` inside `<Suspense>` while keeping Next.js 16 `cacheComponents: true` + `partialPrefetching: true`. Under `cacheComponents: true`, Next.js prerenders the `/` Partial Prerender (`◐ /`) HTML shell at build time before any request exists, so framework bootstrap chunks (`turbopack-*.js`, `__next_f` inline calls) inside the static shell do not receive per-request nonces. Because CSP `'strict-dynamic'` disables `'self'` and any nonce disables `'unsafe-inline'`, Chromium blocked script execution (`9/9` Playwright E2E failures with CSP violations on `turbopack-*.js` and inline bootstrap scripts). Disabling `cacheComponents: true` would forfeit static/PPR edge caching of `/` and regress initial TTFB.

Instead, we enforce the **strictest working static CSP** alongside `cacheComponents: true`:

- `src/proxy.ts` and `next.config.ts` (`poweredByHeader: false`) attach:
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` (plus `upgrade-insecure-requests` on all non-localhost origins).
  - `Strict-Transport-Security`: `max-age=63072000; includeSubDomains`
  - `Cross-Origin-Resource-Policy`: `same-origin`
  - `Cross-Origin-Opener-Policy`: `same-origin`
  - `X-Content-Type-Options`: `nosniff`
  - `Referrer-Policy`: `no-referrer`
  - `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
- **Zod v4 CSP Fix:** Browser Playwright tests initially surfaced a `script-src` `"eval"` `securitypolicyviolation` caused by Zod v4's `allowsEval` `new Function("")` JIT probe at schema construction time. `src/contracts/zodCsp.ts` sets `z.config({ jitless: true })` in browser contexts before any schema initializes, reducing runtime CSP violations across idle and analysis flows to **0** (`tests/e2e/analyzer.spec.ts`).
- `GET /api/health` and `POST /api/analyze` both emit `Cache-Control: no-store`.

## Abuse Cases Tested

All 12 API abuse scenarios are verified deterministically in [`tests/unit/api-abuse.test.ts`](../tests/unit/api-abuse.test.ts):

| #   | Abuse Scenario                                              | Expected Behaviour                        | Test Assertion |
| --- | ----------------------------------------------------------- | ----------------------------------------- | -------------- |
| 1   | Oversized `Content-Length` header (`999999`)                | Reject early with `413 payload_too_large` | Test 1         |
| 2   | Chunked stream exceeding byte limit (`36 KB`)               | Abort stream read with `413`              | Test 2         |
| 3   | Malformed JSON payload (`{bad json`)                        | Reject with `400 invalid_json`            | Test 3         |
| 4   | Non-JSON / missing `Content-Type` (`text/plain`, omitted)   | Reject with `400 invalid_content_type`    | Test 4         |
| 5   | Unexpected extra JSON field (`AnalyzeRequestSchema` strict) | Reject with `400 invalid_request`         | Test 5         |
| 6   | Oversized text > `MAX_INPUT_CHARS` (`5001` chars)           | Reject with `400 too_long`                | Test 6         |
| 7   | Unsupported `kind` or `language` enum value                 | Reject with `400 invalid_request`         | Test 7         |
| 8   | URL flood (`11` URLs in one payload, max `10`)              | Reject with `400 too_many_urls`           | Test 8         |
| 9   | Mismatched `Origin` (`https://evil.example`)                | Reject with `403 origin_mismatch`         | Test 9         |
| 10  | Absent `Origin` with mismatched `Referer`                   | Reject with `403 origin_mismatch`         | Test 10        |
| 11  | Single-IP flood (`>15/min`) + `10,000` distinct IP keys     | `429` + `Retry-After`; buckets <= `5000`  | Test 11        |
| 12  | `50,000`-char pathological ReDoS input                      | Core `< 200ms`; API rejects `413`         | Test 12        |

## Secret Scanning & Supply Chain

- `.gitignore` excludes `.env*` except `.env.example`.
- `.gitleaks.toml` configures repository secret scanning and allowlists obviously fake reserved test fixtures (`sk-test-*`, `90000 00000`, `example.com`).
- `.github/dependabot.yml` checks `npm` and `github-actions` monthly for grouped minor/patch updates (ignoring semver-major updates for manual review).
- `npm audit --omit=dev`: `0` production runtime vulnerabilities (verified offline on lockfile). Any future dev-only transitive advisories in build/test tooling (Next/ESLint/Playwright) are tracked via Dependabot without blocking runtime safety.
