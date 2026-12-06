# AI Scam Shield

AI Scam Shield: Detect, Explain & Prevent Digital Scams. Build an AI-powered solution that can identify and assess digital scams such as phishing messages, fraudulent websites, fake offers, suspicious emails, and social-engineering attempts. The solution should explain why content appears risky and help users make safer decisions through clear, actionable guidance.

> **Non-commercial hackathon project:** Built for the Google PromptWars hackathon. Guidance provided by this tool is informational and not a guarantee. In accordance with Google Safe Browsing terms, this application is strictly for non-commercial use.

## What it does

The framework-free core detection, redaction, fusion, and advice engine (`src/core/`) is implemented and runs deterministically offline:

- Validates and normalises pasted messages, links, or email blocks (NFKC, zero-width stripping, homoglyph folding with original-text span mapping).
- Extracts URLs (including defanged `hxxp`/`[.]`), `upi://` deep links, risky schemes, emails, Indian phone numbers, UPI IDs, currency amounts, and brand mentions.
- Evaluates 38 data-driven scam and negative-evidence rules across English, Hinglish, and Devanagari Hindi, plus `tldts`-based URL lookalike checks and RFC 5322 email header checks.
- Redacts PII (phones, OTPs, Aadhaar, PAN, Luhn-valid cards, account numbers, email/UPI local parts) while preserving URLs and brands.
- Combines deterministic scores under strict floor/cap invariants with sanitized advisory LLM input (when provided) and generates India-first next steps (`1930`, `cybercrime.gov.in`, Sanchar Saathi Chakshu, bank helpline) plus redacted complaint summaries.

Live provider adapters (`src/providers/`), API analysis routes, and the interactive analyzer UI are coming in later phases.

## Live demo

Coming in a later phase.

## Architecture overview

Implemented in `src/core/` with strict ESLint-enforced isolation from Next.js, React, provider adapters, and server env config. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full pipeline diagram, numeric thresholds, floor/cap invariants, and dependency rules.

- **Domain core (`src/core/`):** Implemented and unit-tested offline.
- **Provider adapters (`src/providers/`) & Analyzer UI (`src/components/`):** Coming in a later phase.

## How Google services are used

- **Google Safe Browsing API (Lookup API):** Planned for URL reputation checks in later phases using a server-side API key (`GOOGLE_SAFE_BROWSING_API_KEY`).
- **Google Gemini API via AI Studio:** Planned for translation and as a fallback LLM using a server-side free-tier AI Studio key (`GEMINI_API_KEY`, configurable `GEMINI_MODEL`).
- **Gemma 4 31B IT via Jarvis Labs:** Planned primary LLM (`gemma-4-31b-it`) accessed through Jarvis Labs' OpenAI-compatible endpoint (`https://models.jarvislabs.net/v1`). To be explicit and accurate: **Gemma is served by Jarvis Labs, not Google Cloud**.

This project uses no Google Cloud billing services (no Cloud Translation, Firestore, Maps, or Cloud TTS). Live service calls are not enabled in this scaffolding phase; only typed environment configuration and readiness reporting (`/api/health`) are active.

## Security model

Stateless Next.js server with no database, no user accounts, and no persisted user input. Server-side environment validation (`src/config/env.ts`), baseline HTTP security headers (`next.config.ts`), and `Cache-Control: no-store` on `/api/health` are active now. Full threat model and hardening details are documented in [docs/SECURITY.md](docs/SECURITY.md).

## Accessibility

Baseline accessible layout (`<html lang="en">`, skip link, semantic landmarks, visible keyboard focus, high-contrast color tokens, responsive at 320px width and 200% zoom) verified with `@axe-core/playwright`. Full details will be tracked in [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md).

## Evaluation results

Coming in a later phase. See [docs/EVAL.md](docs/EVAL.md) for the planned evaluation structure.

## Limitations

Coming in a later phase. Note: Outputs are guidance only, not a guarantee, and this project is strictly non-commercial.

## Run/test commands

| Command                 | Description                                                |
| ----------------------- | ---------------------------------------------------------- |
| `npm run dev`           | Start local Next.js development server                     |
| `npm run build`         | Build production bundle (works with no env vars set)       |
| `npm run start`         | Start production Next.js server                            |
| `npm run lint`          | Run ESLint (including `src/core` boundary rules)           |
| `npm run typecheck`     | Generate Next.js route types and run strict `tsc --noEmit` |
| `npm run format`        | Format codebase with Prettier                              |
| `npm run format:check`  | Verify Prettier formatting                                 |
| `npm test`              | Run Vitest unit tests offline                              |
| `npm run test:coverage` | Run Vitest unit tests with V8 coverage report              |
| `npm run test:e2e`      | Run Playwright + axe-core end-to-end tests                 |
| `npm run check`         | Run `lint`, `typecheck`, `test`, and `build` sequentially  |

## Environment variables

All variables are server-side only (none use `NEXT_PUBLIC_`). Missing API keys do not crash builds or startup; services report `"not configured"` cleanly. See [.env.example](.env.example) for templates.

| Variable                       | Required | Default                            | Purpose                                                  |
| ------------------------------ | -------- | ---------------------------------- | -------------------------------------------------------- |
| `JARVISLABS_API_KEY`           | Optional | —                                  | API key for Jarvis Labs OpenAI-compatible Gemma endpoint |
| `JARVISLABS_BASE_URL`          | Optional | `https://models.jarvislabs.net/v1` | Base URL for Jarvis Labs LLM API                         |
| `JARVISLABS_MODEL`             | Optional | `gemma-4-31b-it`                   | Model ID on Jarvis Labs                                  |
| `GOOGLE_SAFE_BROWSING_API_KEY` | Optional | —                                  | API key for Google Safe Browsing Lookup API              |
| `GEMINI_API_KEY`               | Optional | —                                  | Google AI Studio key for Gemini fallback and translation |
| `GEMINI_MODEL`                 | Optional | `gemini-3-flash-preview`           | Gemini Flash model ID                                    |
| `LLM_PROVIDER`                 | Optional | `jarvis`                           | Active primary LLM provider (`jarvis` \| `gemini`)       |
| `LLM_TIMEOUT_MS`               | Optional | `20000`                            | Upstream LLM request timeout in milliseconds             |
| `MAX_INPUT_CHARS`              | Optional | `5000`                             | Maximum allowed user submission characters               |
| `MAX_URLS`                     | Optional | `10`                               | Maximum URLs extracted and checked per submission        |

## Grading criterion -> where to look in the code

| Grading criterion           | Where to look in the code                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Code Quality                | `tsconfig.json`, `eslint.config.mjs`, `.prettierrc`, `src/core/README.md`, `docs/ARCHITECTURE.md`                                           |
| Security                    | `src/config/env.ts`, `next.config.ts`, `src/app/api/health/route.ts`, `.github/workflows/ci.yml`, `docs/SECURITY.md`                        |
| Efficiency                  | `src/config/env.ts` (`LLM_TIMEOUT_MS`, `MAX_INPUT_CHARS`, `MAX_URLS`), stateless server architecture                                        |
| Testing                     | `vitest.config.ts`, `playwright.config.ts`, `tests/unit/`, `tests/e2e/`, `.github/workflows/ci.yml`                                         |
| Accessibility               | `src/styles/tokens.css`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `tests/e2e/home.spec.ts`, `docs/ACCESSIBILITY.md` |
| Google Services usage       | `src/config/env.ts`, `.env.example`, `src/providers/README.md`, `src/app/api/health/route.ts`                                               |
| Problem Statement Alignment | `README.md`, `src/app/page.tsx`, `docs/ARCHITECTURE.md`, `src/core/README.md`                                                               |
