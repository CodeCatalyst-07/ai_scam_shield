# AI Scam Shield

[![CI](https://github.com/CodeCatalyst-07/ai_scam_shield/actions/workflows/ci.yml/badge.svg)](https://github.com/CodeCatalyst-07/ai_scam_shield/actions/workflows/ci.yml)

AI Scam Shield: Detect, Explain & Prevent Digital Scams. Build an AI-powered solution that can identify and assess digital scams such as phishing messages, fraudulent websites, fake offers, suspicious emails, and social-engineering attempts. The solution should explain why content appears risky and help users make safer decisions through clear, actionable guidance.

> **Non-commercial hackathon project:** Built for the Google PromptWars hackathon. Guidance provided by this tool is informational and not a guarantee. In accordance with Google Safe Browsing terms, this application is strictly for non-commercial use.

## What it does

- **Deterministic Scam Analysis (`src/core/`):** Validates and normalises pasted messages, links, or email blocks (NFKC, zero-width stripping, homoglyph folding with original-text span mapping); extracts URLs (including defanged `hxxp`/`[.]`), `upi://` deep links, risky schemes, emails, Indian phone numbers, UPI IDs, currency amounts, and brand mentions (including RBI-mandated `.bank.in` official domains); evaluates 39 data-driven text rules across English, Hinglish, Hindi, and Marathi plus `tldts` URL lookalike and RFC 5322 email header checks.
- **PII Redaction & Floor/Cap Fusion (`src/core/`):** Redacts phones, OTPs, Aadhaar, PAN, Luhn-valid cards, account numbers, and email/UPI local parts before any model sees text; fuses deterministic signals, URL reputation, and optional sanitized LLM output under strict floor/cap invariants; generates India-first next steps (`1930`, `cybercrime.gov.in`, Sanchar Saathi Chakshu, bank helpline) and client-side masked report/family share summaries (`src/core/advice/share.ts`, `summary.ts`).
- **Backend API & Providers (`src/providers/`, `src/services/`, `src/app/api/analyze/`):** Stateless `POST /api/analyze` endpoint orchestrating parallel Google Safe Browsing checks and Jarvis/Gemini LLM analysis with graceful degradation, placeholder-protected Indian-language translation returning a non-destructive `translated` payload alongside English originals, salted IP rate limiting, and allowlist-only structured logging.
- **Calm Multilingual & Simple UI (`src/components/`, `src/content/`):** Light-theme accessible interface using `Atkinson Hyperlegible Next` + `Noto Sans Devanagari`, instant **English / हिन्दी / मराठी** switching with lazy-loaded dictionaries, **Simple view** (`mode: "simple"`), browser `SpeechSynthesis` **Read aloud**, `@media (forced-colors: active)` support, inline evidence phrases (`<mark>` + `#flag-n`), defanged Safe Browsing link badges, and one-click masked report/family sharing.

![AI Scam Shield home input view](docs/screenshots/idle.png)

![AI Scam Shield critical scam assessment view](docs/screenshots/critical.png)

## Languages and accessibility

- **Static UI vs AI Translation:** Interface labels, 17 action steps, all 59 rule labels/explanations, tactic meters, warnings, and family-share templates are pre-written in English (`en`), Hindi (`hi`), and Marathi (`mr`) and loaded lazily per language. Only the optional AI plain-language summary and evidence notes (`modelSummary`, `evidence[].why`) are machine-translated on demand via Gemini with placeholder protection, keeping the original English explanation visible under **Show original English**.
- **Translation Review Status:** Hindi and Marathi dictionaries are machine-drafted and awaiting native speaker review (exported side-by-side in [docs/i18n-review.md](docs/i18n-review.md) via `npm run i18n:export`).
- **Simple View:** Single-column `760px` layout, `20px` base text (`1.7` line-height), `56px` buttons, top 3 plain steps (**Do this first**), top 3 rule cards with quotes collapsed, hidden tactic meter, and collapsed message/links unless flagged.
- **Read Aloud:** Uses the browser's built-in `SpeechSynthesis` API (no cloud TTS or network requests) to read the verdict and first 3 steps—never the user's pasted message text—and hides itself when no matching voice is available.
- **High Contrast & Forced Colors:** Includes `@media (forced-colors: active)` rules using system colors (`Highlight`, `Mark`, `ButtonBorder`) and a manual test script in [docs/MANUAL-A11Y-TEST.md](docs/MANUAL-A11Y-TEST.md).

![AI Scam Shield Hindi critical view](docs/screenshots/hindi-critical.png)

![AI Scam Shield Simple View critical view](docs/screenshots/simple-critical.png)

## How to use it

1. Paste a suspicious SMS, WhatsApp text, email with headers, or website address into the input box (or click one of the 4 sample chips).
2. Leave format on **Auto-detect** (or pick SMS, Website link, or Email) and optionally enter who the message claims to be from.
3. Select **Check this** to run local scam rules, URL reputation lookup, and AI explanation.
4. Select what you have already done under **What to do right now** (`Nothing yet`, `Shared OTP`, `Sent money`, etc.) to reorder steps and surface immediate India helplines (`1930`, `cybercrime.gov.in`, Sanchar Saathi Chakshu).
5. Use **Copy report summary** (PII-masked) or **Copy message for family** to report or warn relatives without sharing sensitive OTPs or phone numbers.

### API Example (`POST /api/analyze`)

```bash
curl -sS -X POST http://127.0.0.1:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "kind": "message",
    "text": "Urgent: your SBI KYC expires today. Click https://sbi-kyc.example/login",
    "language": "en"
  }'
```

## Architecture overview

Layered stateless architecture with ESLint-enforced boundaries (`src/app -> src/services -> (src/providers, src/core)`, `src/providers -> src/core`, `src/core -> nothing`). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the request sequence, degraded modes table, numeric thresholds, and floor/cap invariants.

## How Google services are used

1. **Google Safe Browsing (Lookup API v4):** Checks every extracted `http`/`https` link in a single batched request (`POST threatMatches:find` using `x-goog-api-key` header). Only URLs with query strings and fragments stripped are sent. A `"listed"` verdict enforces the highest risk level (`"critical"`), requires non-commercial hackathon use, uses hedged wording, and marks links with `googleDerived` so the UI displays `"Advisory provided by Google"` only on Google-derived warnings.
2. **Google Gemini (free AI Studio key):** Used via `generativelanguage.googleapis.com` (`x-goog-api-key` header) to translate **only** the AI-generated English explanation (`plainSummary` and evidence `why` strings) into supported Indian languages (`hi`, `mr`, `bn`, `ta`, `te`, `gu`, `kn`, `ml`, `pa`) with `⟦Pn⟧` placeholder protection for URLs, numbers, and brands. Optionally acts as a fallback analyser when `LLM_FALLBACK_PROVIDER=gemini` (sending redacted text only; free-tier requests may be used by Google to improve its products).
3. **Gemma 4 31B IT via Jarvis Labs:** Primary analyser (`gemma-4-31b-it`), **served by Jarvis Labs (`models.jarvislabs.net/v1`), not Google Cloud**.

### Outbound Data-Flow Table

| Destination                         | What leaves our server                                                                                               | Redacted / sanitised?                                                            | Notes                                                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Jarvis Labs** (Gemma 4 31B IT)    | Redacted message/email text, redacted `senderHint` (`<= 100` chars), fired rule IDs/labels, defanged URLs, brand IDs | **Yes** — PII masked (`[PHONE_1]`, `[OTP_1]`, `[CARD_1]`, etc.)                  | Primary analyser when `LLM_PROVIDER=jarvis`                                                                       |
| **Google Safe Browsing**            | `http`/`https` URLs only                                                                                             | **Query strings & fragments stripped**                                           | Never sends message text; caches results (`<= 30m` listed / `5m` not listed)                                      |
| **Google Gemini** (Translate)       | AI-generated English `plainSummary` & evidence `why` strings only (never raw user text)                              | **Yes** — never sends pasted user text; URLs/numbers/brands replaced with `⟦Pn⟧` | Returns `translated` object separately while preserving English originals on the server response                  |
| **Browser Device (`localStorage`)** | Language (`en`/`hi`/`mr`) and `Simple view` preference only                                                          | **N/A** — message text is never stored on device or server                       | Wrapped in `try/catch` so blocked storage degrades gracefully to tab memory                                       |
| **Google Gemini** (Fallback LLM)    | Same payload as Jarvis Labs                                                                                          | **Yes** — redacted text only                                                     | Only called if `LLM_FALLBACK_PROVIDER=gemini` and primary fails; free tier may be used to improve Google products |

This project uses **no Google Cloud billing services** (no Cloud Translation, Firestore, Maps, or Cloud TTS).

## Security model

Stateless Next.js server with no database, no user accounts, and no stored user input. See [docs/SECURITY.md](docs/SECURITY.md) for the threat model, SSRF avoidance, key handling, rate limiting, Origin checks, and allowlist logging policy.

## Accessibility highlights

- Light-only high-contrast palette verified mathematically in [tests/unit/styles/contrast.test.ts](tests/unit/styles/contrast.test.ts) (`#1B1F24` on `#F7F8FA` / `#FFFFFF`, `44px+` touch targets, `#767E89` interactive control borders).
- Self-hosted **Atkinson Hyperlegible Next** font via `next/font/google`, `18px` body text, `1.6` line height, and `3px` high-contrast `:focus-visible` outlines.
- Keyboard-only flow from `"Skip to main content"` through form submission, focus moving automatically to the verdict heading, `<mark>` + `[n]` evidence anchors, and `"Sent money"` action chip updates announced via polite ARIA live regions.
- Verified with zero `@axe-core/playwright` violations across `idle`, `critical`, `low`, `degraded`, and `error` states, and tested at `320px` width and `640px` (`200%` zoom equivalent) with zero horizontal overflow. See [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md).

## Evaluation results

Offline golden regression suite (`tests/fixtures/golden.ts`) currently verifies 67 labelled cases (39 legitimate, 28 scams across English, Hinglish, Hindi, and Marathi). See [docs/EVAL.md](docs/EVAL.md) for evaluation plans.

## Limitations

Outputs are guidance only, not a guarantee, and this project is strictly non-commercial. In-memory rate limiting is per-serverless-instance and best-effort (see [docs/SECURITY.md](docs/SECURITY.md)).

## Run/test commands

| Command                 | Description                                                              |
| ----------------------- | ------------------------------------------------------------------------ |
| `npm run dev`           | Start local Next.js development server                                   |
| `npm run build`         | Build production bundle (works with no env vars set)                     |
| `npm run start`         | Start production Next.js server                                          |
| `npm run lint`          | Run ESLint (including architecture boundary rules)                       |
| `npm run typecheck`     | Generate Next.js route types and run strict `tsc --noEmit`               |
| `npm run format`        | Format codebase with Prettier                                            |
| `npm run format:check`  | Verify Prettier formatting                                               |
| `npm test`              | Run Vitest unit tests offline                                            |
| `npm run test:coverage` | Run Vitest unit tests with V8 coverage thresholds                        |
| `npm run test:e2e`      | Run Playwright + axe-core end-to-end tests                               |
| `npm run screenshots`   | Capture light-theme UI screenshots into `docs/screenshots/`              |
| `npm run size`          | Check `/` first-load client JS gzip budget after `npm run build`         |
| `npm run i18n:export`   | Generate side-by-side localization review table (`docs/i18n-review.md`)  |
| `npm run smoke:live`    | Optional manual probe of configured keys in `.env.local` (not run in CI) |
| `npm run check`         | Run `lint`, `typecheck`, `test`, and `build` sequentially                |

## Environment variables

All variables are server-side only (none use `NEXT_PUBLIC_`). Missing API keys do not crash builds or startup; services degrade gracefully. See [.env.example](.env.example) for templates.

| Variable                       | Required | Default                            | Purpose                                                         |
| ------------------------------ | -------- | ---------------------------------- | --------------------------------------------------------------- |
| `JARVISLABS_API_KEY`           | Optional | —                                  | API key for Jarvis Labs OpenAI-compatible Gemma endpoint        |
| `JARVISLABS_BASE_URL`          | Optional | `https://models.jarvislabs.net/v1` | Base URL for Jarvis Labs LLM API                                |
| `JARVISLABS_MODEL`             | Optional | `gemma-4-31b-it`                   | Model ID on Jarvis Labs                                         |
| `GOOGLE_SAFE_BROWSING_API_KEY` | Optional | —                                  | API key for Google Safe Browsing Lookup API                     |
| `SAFE_BROWSING_TIMEOUT_MS`     | Optional | `4000`                             | Safe Browsing request timeout in ms                             |
| `GEMINI_API_KEY`               | Optional | —                                  | Google AI Studio key for Gemini translation & optional fallback |
| `GEMINI_MODEL`                 | Optional | `gemini-3.5-flash-lite`            | Gemini model ID for analysis fallback                           |
| `GEMINI_TRANSLATE_MODEL`       | Optional | `gemini-3.5-flash-lite`            | Gemini model ID for translation                                 |
| `TRANSLATE_TIMEOUT_MS`         | Optional | `6000`                             | Translation request timeout in ms                               |
| `LLM_PROVIDER`                 | Optional | `jarvis`                           | Active primary LLM provider (`jarvis` \| `gemini`)              |
| `LLM_FALLBACK_PROVIDER`        | Optional | `none`                             | Optional fallback LLM (`none` \| `gemini` \| `jarvis`)          |
| `LLM_TIMEOUT_MS`               | Optional | `20000`                            | Upstream LLM request timeout in ms                              |
| `LLM_MAX_TOKENS`               | Optional | `1200`                             | Max output tokens requested from the LLM (`200..4000`)          |
| `MAX_INPUT_CHARS`              | Optional | `5000`                             | Maximum allowed user submission characters                      |
| `MAX_URLS`                     | Optional | `10`                               | Maximum URLs extracted and checked per submission               |
| `RATE_LIMIT_PER_MINUTE`        | Optional | `15`                               | Per-instance requests/minute allowed per salted IP hash         |
| `RATE_LIMIT_SALT`              | Optional | `""`                               | Optional secret salt for SHA-256 IP hashing                     |

## Grading criterion -> where to look in the code

| Grading criterion           | Where to look in the code                                                                                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code Quality                | `tsconfig.json`, `eslint.config.mjs`, `src/core/`, `src/providers/`, `src/services/`, `docs/ARCHITECTURE.md`                                                                                    |
| Security                    | `src/config/env.ts`, `src/core/redact/`, `src/core/model/prompt.ts`, `src/services/rateLimit.ts`, `src/services/logger.ts`, `src/services/analyzeHttp.ts`, `next.config.ts`, `docs/SECURITY.md` |
| Efficiency                  | `src/services/analyze.ts` (parallel `Promise.allSettled`), `src/providers/safeBrowsing.ts` (batched Lookup + bounded cache), `src/config/env.ts`                                                |
| Testing                     | `vitest.config.mts`, `playwright.config.ts`, `tests/unit/`, `tests/fixtures/golden.ts`, `tests/e2e/`, `.github/workflows/ci.yml`                                                                |
| Accessibility               | `src/styles/tokens.css`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `tests/e2e/home.spec.ts`, `docs/ACCESSIBILITY.md`                                                     |
| Google Services usage       | `src/providers/safeBrowsing.ts`, `src/providers/gemini.ts`, `src/services/translate.ts`, `src/config/env.ts`, `README.md`                                                                       |
| Problem Statement Alignment | `README.md`, `src/core/rules/`, `src/core/advice/`, `src/services/analyze.ts`, `tests/fixtures/golden.ts`                                                                                       |
