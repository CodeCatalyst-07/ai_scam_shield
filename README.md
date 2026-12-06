# AI Scam Shield

AI Scam Shield: Detect, Explain & Prevent Digital Scams. Build an AI-powered solution that can identify and assess digital scams such as phishing messages, fraudulent websites, fake offers, suspicious emails, and social-engineering attempts. The solution should explain why content appears risky and help users make safer decisions through clear, actionable guidance.

> **Non-commercial hackathon project:** Built for the Google PromptWars hackathon. Guidance provided by this tool is informational and not a guarantee. In accordance with Google Safe Browsing terms, this application is strictly for non-commercial use.

## What it does

- **Deterministic Scam Analysis (`src/core/`):** Validates and normalises pasted messages, links, or email blocks (NFKC, zero-width stripping, homoglyph folding with original-text span mapping); extracts URLs (including defanged `hxxp`/`[.]`), `upi://` deep links, risky schemes, emails, Indian phone numbers, UPI IDs, currency amounts, and brand mentions (including RBI-mandated `.bank.in` official domains); evaluates 39 data-driven rules across English, Hinglish, and Devanagari Hindi, `tldts` URL lookalike checks, and RFC 5322 email header checks.
- **PII Redaction & Floor/Cap Fusion (`src/core/`):** Redacts phones, OTPs, Aadhaar, PAN, Luhn-valid cards, account numbers, and email/UPI local parts before any model sees text; fuses deterministic signals, URL reputation, and optional sanitized LLM output under strict floor/cap invariants; generates India-first next steps (`1930`, `cybercrime.gov.in`, Sanchar Saathi Chakshu, bank helpline).
- **Backend API & Providers (`src/providers/`, `src/services/`, `src/app/api/analyze/`):** Stateless `POST /api/analyze` endpoint orchestrating parallel Google Safe Browsing checks and Jarvis/Gemini LLM analysis with graceful degradation, placeholder-protected Indian-language translation, salted IP rate limiting, and allowlist-only structured logging.

The interactive web analyzer UI (`src/components/`) is coming in the next phase.

## Live demo

Coming in a later phase.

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

| Destination                      | What leaves our server                                                                                               | Redacted / sanitised?                                                             | Notes                                                                                                             |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Jarvis Labs** (Gemma 4 31B IT) | Redacted message/email text, redacted `senderHint` (`<= 100` chars), fired rule IDs/labels, defanged URLs, brand IDs | **Yes** — PII masked (`[PHONE_1]`, `[OTP_1]`, `[CARD_1]`, etc.)                   | Primary analyser when `LLM_PROVIDER=jarvis`                                                                       |
| **Google Safe Browsing**         | `http`/`https` URLs only                                                                                             | **Query strings & fragments stripped**                                            | Never sends message text; caches results (`<= 30m` listed / `5m` not listed)                                      |
| **Google Gemini** (Translate)    | English AI `plainSummary` & evidence `why` strings only                                                              | **Yes** — never receives raw user input; URLs/numbers/brands replaced with `⟦Pn⟧` | Only called when `language !== "en"` and model output exists                                                      |
| **Google Gemini** (Fallback LLM) | Same payload as Jarvis Labs                                                                                          | **Yes** — redacted text only                                                      | Only called if `LLM_FALLBACK_PROVIDER=gemini` and primary fails; free tier may be used to improve Google products |

This project uses **no Google Cloud billing services** (no Cloud Translation, Firestore, Maps, or Cloud TTS).

## Security model

Stateless Next.js server with no database, no user accounts, and no stored user input. See [docs/SECURITY.md](docs/SECURITY.md) for the threat model, SSRF avoidance, key handling, rate limiting, Origin checks, and allowlist logging policy.

## Accessibility

Baseline accessible layout (`<html lang="en">`, skip link, semantic landmarks, visible keyboard focus, high-contrast color tokens, responsive at 320px width and 200% zoom) verified with `@axe-core/playwright`. Full details will be tracked in [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md).

## Evaluation results

Offline golden regression suite (`tests/fixtures/golden.ts`) currently verifies 60 labelled cases (35 legitimate, 25 scams across English, Hinglish, and Hindi). See [docs/EVAL.md](docs/EVAL.md) for evaluation plans.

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
