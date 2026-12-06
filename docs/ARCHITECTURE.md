# Architecture

> **Phase 2.4 Status:** `src/core/`, `src/contracts/`, `src/providers/`, `src/services/`, `POST /api/analyze`, lazy-loaded UI bundles, multilingual dictionaries (`en`, `hi`, `mr`), Gemini explanation translation merging, Simple Mode, and `SpeechSynthesis` Read Aloud are implemented and verified offline with Vitest, `msw`, Testing Library, and Playwright + `@axe-core/playwright`.

## Internationalization & Lazy Loading (`src/content/`, `src/components/`)

- **Bundle Splitting:** The idle home route `/` downloads only `AppShell`, `Header`, `Analyzer`, `AnalyzerForm`, and `enCopy` (`src/content/en.ts`). `ResultsView`, `analyzeClient` + `zod` validation, `core/advice`, `core/redact`, result-only dictionaries (`steps.*`, `findings.*`, `notes.*`), and `hi`/`mr` language packs load strictly via dynamic `import()` when needed.
- **Stable Keys & Type Safety:** Core exports derived unions (`RuleId` across 59 rules, `StepId` across 17 steps, `WhatWouldChangeId`, `DeterministicMissingInfoId`) so TypeScript enforces full coverage across English, Hindi, and Marathi dictionaries. Missing keys at runtime fall back to English tagged `lang="en"`.
- **Non-Destructive Translation Merge:** `AnalyzeResponse` keeps original English strings in `modelSummary` and `evidence[].why` and places Gemini-translated strings in a nullable `translated: { language, summary, evidenceWhys }` object. When switching languages on an existing result, `useAnalyzer` caches responses by language in tab memory and merges **only** `translated`, leaving verdict, findings, links, and tactics unchanged.

## Layers & Dependency Rule

```text
src/app (Route handlers + pages)  ── & ── src/components / src/lib
   │                                          │
   ▼                                          ▼ (contracts + pure core helpers only; never services/providers)
src/services (Orchestration, translation protection, rate limit, allowlist logger)
   │
   ├──▶ src/providers (JarvisLlm, GeminiLlm, GeminiTranslate, SafeBrowsingUrlReputation)
   │         │
   │         ▼ (types & ports only)
   └──▶ src/contracts ──▶ src/core (Framework-free pure engine: rules, url, email, redact, fusion, model, advice)
```

- `src/core` imports nothing from `next`, `react`, `src/providers`, `src/services`, `src/app`, or `src/config`.
- `src/contracts` contains shared Zod/TS API contracts (`AnalyzeResponseSchema`) importing only `zod` and `@/core/types`.
- `src/components` and `src/lib` may import `src/contracts` and specific pure modules from `src/core` (e.g., `redact`, `advice/plan`, `advice/summary`, `advice/share`), never `src/services`, `src/providers`, or `src/config/env`.
- `src/providers` implements `src/core/ports.ts` (`LlmPort`, `UrlReputationPort`, `TranslatePort`) using native `fetch` and never imports `src/services` or `src/app`.
- `src/services` depends on `src/core` port interfaces via dependency injection (`createProviders(env)` builds concrete adapters at the boundary) and never imports `src/app`.
- Enforced by ESLint `no-restricted-imports` + `no-console` in `eslint.config.mjs` and `tests/unit/architecture-boundary.test.ts`.

## Request Sequence (`POST /api/analyze`)

```text
Client ──POST /api/analyze──▶ Route Guard (Content-Type, maxBytes 413, Origin 403, RateLimit 429, Zod 400)
                                 │
                                 ▼
                       analyzeService.analyze()
                         ├─ 1. validateInput & analyzeDeterministic (normalise, extract, rules, URL, email)
                         ├─ 2. redact(text) & redact(senderHint)  [PII masked before any external call]
                         ├─ 3. Promise.allSettled (started concurrently):
                         │      ├─ UrlReputationPort.check(stripped http/https URLs)
                         │      └─ LlmPort.analyze(buildAnalysisPrompt(redacted, nonce))
                         │            └─ on failure -> optional fallback once; on unusable JSON -> 1 repair retry
                         ├─ 4. fuse(deterministic, { reputation, modelOpinion }) -> clamp(suggested, floor, cap)
                         ├─ 5. locateEvidenceSpans() & optional translateExplanation() [only AI text, ⟦Pn⟧ protected]
                         └─ 6. allowlist logger + AnalyzeResponse (schemaVersion: 1, Cache-Control: no-store)
```

## Degraded Modes

| Failure Condition                                                                                       | `meta.degraded` Flag        | Runtime Behavior                                                                                         |
| ------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------- |
| Primary LLM unconfigured, timed out, failed (after optional fallback), or unusable after 1 repair retry | `"model_unavailable"`       | Returns complete rules-only `FinalAnalysis` (`usedModel: false`, `modelSummary: null`)                   |
| Safe Browsing unconfigured, timed out, or errored (with URLs present)                                   | `"reputation_unavailable"`  | Maps links to `verdict: "unknown"`, `googleDerived: false`, and proceeds with deterministic + LLM checks |
| Translation unconfigured, failed, or placeholder check failed                                           | `"translation_unavailable"` | Falls back cleanly to English (`translation.translated: false`)                                          |

## Thresholds (`src/core/fusion/thresholds.ts`)

| Constant                       | Value | Rationale                                                                               |
| ------------------------------ | ----- | --------------------------------------------------------------------------------------- |
| `PER_FAMILY_CAP`               | `45`  | Prevents repetition inside one signal family from dominating the total score            |
| `NEG_TOTAL_CAP`                | `-30` | Caps negative-evidence reductions from routine OTP/transaction notices                  |
| `URL_NEG_OVERRIDE_WEIGHT`      | `15`  | Disables `NEG` reductions when any suspicious URL finding (`weight >= 15`) is present   |
| `SCORE_BANDS.cautionMin`       | `15`  | Minimum score for `"caution"` (`Be careful`)                                            |
| `SCORE_BANDS.likelyMin`        | `35`  | Minimum score for `"likely"` (`Likely a scam`)                                          |
| `SCORE_BANDS.criticalMin`      | `60`  | Minimum score for `"critical"` (`Almost certainly a scam`)                              |
| `REPUTATION_NOT_LISTED_DELTA`  | `-3`  | Minor adjustment when all checked URLs are `"not_listed"`; never lowers below floor     |
| `SHORT_INPUT_CONFIDENCE_CHARS` | `30`  | Short inputs default to `"low"` confidence unless a hard floor or reputation hit exists |

## Floor and Cap Fusion Logic

`fuse()` computes `finalLevel = clamp(modelOpinion?.suggestedLevel ?? baselineLevel, floor, cap)`.

- **Floor Rules (Never Overridden Downward):** Safe Browsing `"listed"` -> `"critical"`; `hardFloor` rules (`CRED-OTP-SHARE-REQUEST`, `CRED-PIN-CVV-PASSWORD`, `CRED-REMOTE-ACCESS-APP`, `PAY-UPI-PIN-TO-RECEIVE`, `PAY-QR-TO-RECEIVE`) -> `"likely"`; `>= 3` of `{ AUTH, FEAR, SECR, PAY }` -> `"critical"`; `PAY-ADVANCE-FEE` + `{ ACT, CHAN, RWD }` -> `"likely"`; `AUTH` + `FEAR` + `ACT` + non-brand link -> `"likely"`; `INJ-PROMPT-OVERRIDE` -> minimum `"caution"`.
- **Cap Rules (Prevent Over-Escalation):** No non-NEG / suspicious URL / reputation hit -> `"low"`; score `< 15` with no floor -> `"caution"`; otherwise `"critical"`.
- **Why the Model Cannot Override Floor or Cap:** External LLMs are untrusted advisory inputs susceptible to prompt injection or hallucination. Floor/cap bounds guarantee high-confidence scam signals are never downgraded and benign notices are never falsely escalated.
