# AI Scam Shield

AI Scam Shield is a privacy-first, multilingual triage assistant that helps people pause and inspect suspicious SMS messages, emails, chat texts, payment prompts, and links before acting. Rather than claiming certainty, it surfaces concrete warning signals, explains scams in plain language across **English (`en`)**, **Hindi (`hi`)**, and **Marathi (`mr`)** (plus **Hinglish** input), and gives step-by-step recovery or verification actions matched to the user's situation.

## How It Works

1. **Pure Deterministic Triage (`src/core/`):** Every submitted text is normalized (NFKC, zero-width stripping, homoglyph folding), redacted (`[PHONE_n]`, `[OTP_n]`, `[AADHAAR_n]`, `[PAN_n]`, `[CARD_n]`, `[ACCOUNT_n]`, `[EMAIL_USER_n]`, `[UPI_USER_n]`), parsed for `http`/`https` URLs, UPI URIs, emails, phone numbers, and authentication headers, and scored offline against **39 data-driven rules** plus multi-family combinations (`src/core/fusion/`).
2. **Parallel External Checks (`src/providers/` & `src/services/`):** In `POST /api/analyze`, three bounded checks run concurrently: local deterministic analysis, **Google Safe Browsing** URL reputation lookup (query strings and fragments stripped; non-URL submissions skip external lookup), and **Jarvis Labs Gemma** (`gemma-4-31b-it`) with optional **Google Gemini** (`gemini-3.5-flash-lite`) fallback — strictly reading **redacted** text wrapped in cryptographic nonce boundaries (`<<<UNTRUSTED_{nonce}>>>`).
3. **Conservative Fusion & Safe Fallback:** Deterministic scoring runs immediately and enforces hard risk floors and caps (`fuse()`). Model output can enrich plain-language advice or lift risk only when backed by evidence; injected or unavailable providers trigger visible degraded-service banners without blocking triage.
4. **Actionable Guidance (`src/components/analyzer/`):** Results open with a verdict badge (low concern uses an info icon — never a green checkmark), immediate tailored next steps ("Already clicked or shared?", "Not sure", "Hasn't happened"), highlighted evidence spans, a 6-row tactic meter, Safe Browsing link notices, one-click family alert text, **Simple View**, and **Read Aloud**.

## Supported Languages & Translation Honesty

- **Input detection & rules:** Covers English, Hinglish (Romanized Hindi/Marathi), Hindi (`hi`), and Marathi (`mr`).
- **UI localization:** Complete static UI dictionaries (`en`, `hi`, `mr`) for controls, verdict labels, rule explanations, tactic meters, and advice checklists, plus on-demand **Google Gemini** translation (`POST /api/translate`) of dynamic AI explanations.
- **Transparency notice:** Hindi and Marathi static UI dictionaries are machine-drafted for structure and awaiting native-speaker sign-off; full side-by-side tables live in [`docs/i18n-review.md`](docs/i18n-review.md).

## Quickstart

```bash
git clone https://github.com/CodeCatalyst-07/ai_scam_shield.git
cd ai_scam_shield
npm install
cp .env.example .env.local   # Add API keys locally; never commit .env.local
npm run dev
```

All builds and offline checks succeed with **zero API keys** configured; missing keys cleanly activate deterministic degraded mode.

## Commands

| Command                 | Purpose                                                                     |
| ----------------------- | --------------------------------------------------------------------------- |
| `npm run check`         | ESLint, Next `typegen` + `tsc --noEmit`, Vitest unit suite, Next production |
| `npm run test:coverage` | Unit suite + V8 coverage thresholds across `src/core`, `services`, `ui`     |
| `npm run test:e2e`      | Playwright headless Chromium suite (9 tests + `@axe-core/playwright`)       |
| `npm run size`          | Verify root `/` first-load JS gzip stays within budget (`202.0 KiB`)        |
| `npm run eval`          | Recompute offline metrics across dev (142) and held-out (34) fixtures       |
| `npm run deadcode`      | Run `knip` dead-code and unused-export check (`0` issues)                   |
| `npm run i18n:export`   | Regenerate [`docs/i18n-review.md`](docs/i18n-review.md) side-by-side table  |
| `npm run format:check`  | Verify Prettier formatting across the repo                                  |

## Documentation

- [System Architecture & Diagrams](docs/ARCHITECTURE.md)
- [Security Threat Model & CSP Trade-Offs](docs/SECURITY.md) & [Vulnerability Policy](SECURITY.md)
- [Offline & Held-Out Evaluation Report](docs/EVAL.md)
- [Accessibility Compliance](docs/ACCESSIBILITY.md) & [Manual Screen-Reader Checklist](docs/MANUAL-A11Y-TEST.md)
- [Translation Review Tables (en / hi / mr)](docs/i18n-review.md)
- [Vercel Deployment Checklist](docs/DEPLOYMENT.md) & [GitHub Repo Settings](docs/REPO-SETTINGS.md)
- [60–90s Judge Walkthrough Script](docs/DEMO.md)
- [Phase 2.0–2.6 Project Status](docs/PROJECT-STATUS.md)

## Grading Criteria Alignment

| Criterion                       | Evidence in Repository                                                                                                                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Code Quality**                | Strict TS, zero framework imports in `src/core` (`tests/unit/architecture-boundary.test.ts`), ESLint + Prettier + `knip` (`0` issues).                                                                                                                          |
| **Security**                    | PII redaction (`src/core/redact/redact.ts`), nonce prompt boundary & 26 injection tests (`tests/unit/services/injection.test.ts`), 12 API abuse checks (`tests/unit/api-abuse.test.ts`), static CSP + CSP-safe Zod (`src/contracts/zodCsp.ts`, `src/proxy.ts`). |
| **Efficiency**                  | React Server Shell (`◐ /`) with dynamic lazy-loading of result modules (`src/components/analyzer/Analyzer.tsx`) & hi/mr dictionaries; `/` bundle measured at `187.3 KiB` gzip (`npm run size`).                                                                 |
| **Testing**                     | Vitest unit/contract/property suite (`54` files), Playwright E2E + `axe-core` (`9` specs across viewports, keyboard nav, i18n, forced-colors), frozen held-out baseline guard (`tests/unit/core/holdoutBaseline.test.ts`).                                      |
| **Accessibility**               | `Atkinson_Hyperlegible_Next` + `Noto_Sans_Devanagari`, `18px` base, WCAG AA contrast check (`tests/unit/styles/contrast.test.ts`), Simple View, Read Aloud, keyboard-first flows (`tests/e2e/analyzer.spec.ts`).                                                |
| **Google Services Usage**       | Google Safe Browsing (`src/providers/safeBrowsing.ts`) with literal `"Advisory provided by Google"` attribution & caveats; Google Gemini (`src/providers/gemini.ts`) fallback + translation (`src/services/translate.ts`).                                      |
| **Problem Statement Alignment** | Multi-language scam detection, non-coercive uncertainty framing, immediate recovery steps, and offline fallback designed for Indian banking/UPI/courier/impersonation threat patterns.                                                                          |

## Honest Limitations

- **No certainty claims:** AI Scam Shield cannot prove that a message, caller, or URL is trustworthy. Unfamiliar links not flagged by Safe Browsing may still be newly created scam sites.
- **Small synthetic evaluation sets:** `docs/EVAL.md` measures **142** hand-written development cases and **34** held-out cases offline; real-world accuracy outside these synthetic fixtures is unknown. On the frozen first-run untouched held-out baseline, precision was `87.50%` and recall was `38.89%`; after general rule updates (meaning those 34 cases are no longer held-out), re-running achieved `100.00%` precision and `94.44%` recall (`1` subtle pig-butchering opener intentionally stays at `caution`).
- **Safe Browsing privacy trade-off:** `src/providers/safeBrowsing.ts` strips URL query strings and fragments before calling Google Safe Browsing, which avoids leaking tokens but reduces recall on query-keyed phishing URLs.
- **Best-effort rate limiting:** `src/services/rateLimit.ts` stores up to `5,000` SHA-256 salted IP buckets per serverless instance; platform firewall/WAF rules are needed for cross-instance enforcement on Vercel.
- **Pending manual reviews:** Hindi/Marathi copy (`docs/i18n-review.md`) awaits native speaker review, and physical screen-reader testing (`docs/MANUAL-A11Y-TEST.md`) has not yet been signed off.
