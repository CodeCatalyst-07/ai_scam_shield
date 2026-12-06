# Architecture

> **System Overview:** `src/core/` (39 text pattern rules + 14 URL checks + 6 email header checks = 59 `RuleId`s), `src/contracts/` (with `zodCsp.ts`), `src/providers/`, `src/services/` (`httpGuards.ts`, `analyzeResponseBuilder.ts`), lazy-loaded UI bundles, multilingual dictionaries (`en`, `hi`, `mr`), Gemini explanation translation merging, Simple Mode, and `SpeechSynthesis` Read Aloud are implemented and verified offline with Vitest, `msw`, Testing Library, and Playwright + `@axe-core/playwright`.

## Internationalization & Lazy Loading (`src/content/`, `src/components/`)

- **Bundle Splitting:** The idle home route `/` (`187.3 KiB` gzip vs `202.0 KiB` budget in `npm run size`) downloads only `AppShell`, `Header`, `Analyzer`, `AnalyzerForm`, and `enCopy` (`src/content/en.ts`). `ResultsView`, `analyzeClient` + `zod` validation (`src/contracts/zodCsp.ts`), `core/advice`, `core/redact`, result-only dictionaries (`steps.*`, `findings.*`, `notes.*`), and `hi`/`mr` language packs load strictly via dynamic `import()` when needed.
- **Stable Keys & Type Safety:** Core exports derived unions (`RuleId` across 59 rules, `StepId`, `WhatWouldChangeId`, `DeterministicMissingInfoId`) so TypeScript enforces full coverage across English, Hindi, and Marathi dictionaries. Missing keys at runtime fall back to English tagged `lang="en"`.
- **Non-Destructive Translation Merge:** `AnalyzeResponse` keeps original English strings in `modelSummary` and `evidence[].why` and places Gemini-translated strings in a nullable `translated: { language, summary, evidenceWhys }` object. When switching languages on an existing result, `useAnalyzer` caches responses by language in tab memory and merges **only** `translated`, leaving verdict, findings, links, and tactics unchanged.

## Layers & Dependency Rule

```mermaid
flowchart LR
  App["src/app (Route handlers + pages)"]
  UI["src/components & src/lib"]
  Services["src/services (analyze, analyzeHttp, httpGuards, analyzeResponseBuilder, llmOrchestrator, translate, rateLimit, logger)"]
  Providers["src/providers (JarvisLlm, GeminiLlm, GeminiTranslate, SafeBrowsingUrlReputation)"]
  Contracts["src/contracts (AnalyzeRequestSchema, AnalyzeResponseSchema, zodCsp)"]
  Core["src/core (Pure engine: rules, url, email, redact, fusion, model, advice)"]

  App --> Services
  App --> UI
  UI --> Contracts
  UI --> Core
  Services --> Contracts
  Services --> Core
  Services --> Providers
  Providers --> Core
  Contracts --> Core
```

- `src/core` imports nothing from `next`, `react`, `src/providers`, `src/services`, `src/app`, or `src/config`.
- `src/contracts` contains shared Zod/TS API contracts importing only `zod` and `@/core/types` (with `zodCsp.ts` enabling `z.config({ jitless: true })` in browser bundles so strict CSP without `'unsafe-eval'` passes cleanly).
- `src/components` and `src/lib` may import `src/contracts` and specific deep pure modules from `src/core` (for example `redact`, `advice/plan`, `advice/summary`, `advice/share`), never `src/services`, `src/providers`, or `src/config/env`.
- `src/providers` implements `src/core/ports.ts` (`LlmPort`, `UrlReputationPort`, `TranslatePort`) using native `fetch` and never imports `src/services` or `src/app`.
- `src/services` depends on `src/core` port interfaces via dependency injection (`createProviders(env)` builds concrete adapters at the boundary) and never imports `src/app`.
- Enforced by ESLint `no-restricted-imports` + `no-console` in `eslint.config.mjs` and `tests/unit/architecture-boundary.test.ts`.

## Detection & Fusion Pipeline (`src/core/`)

```mermaid
flowchart TD
  Raw["User Input (SMS, email, URL, UPI prompt)"] --> Norm["normalizeText() (NFKC, zero-width strip, homoglyphs)"]
  Norm --> Extract["extractEntities() + parseUrls() + inspectEmailHeaders()"]
  Norm --> Rules["runRules() across 39 pattern rules + guards"]
  Extract --> Scoring["Per-family caps (PER_FAMILY_CAP = 45, NEG_TOTAL_CAP = -30)"]
  Rules --> Scoring
  Scoring --> FloorCap["fuse() computes hard floor & cap + combo escalation"]
  Raw --> Redact["redact() masks phone, OTP, Aadhaar, PAN, card, account, email, UPI"]
  Redact --> Model["Parallel LLM & Safe Browsing (never blocks deterministic score)"]
  Model --> FloorCap
  FloorCap --> Output["FinalAnalysis (level, confidence, tactics, findings, links, advice plan)"]
```

## Request Sequence (`POST /api/analyze`)

```mermaid
sequenceDiagram
  autonumber
  participant C as Client Browser
  participant G as "httpGuards & rateLimit"
  participant S as "analyzeService & Builder"
  participant Core as "src/core (Deterministic)"
  participant GSB as "Google Safe Browsing"
  participant LLM as "Jarvis Gemma / Gemini"

  C->>G: POST /api/analyze (JSON <= MAX_BYTES)
  G->>G: Check Content-Type, 413 byte limit, Origin/Referer, Rate Limit, Zod schema
  G->>S: Validated input
  S->>Core: analyzeDeterministic(input) + redact(text, senderHint)
  par Concurrent External Checks (bounded timeout)
    S->>GSB: Check stripped http/https URLs (if any)
    S->>LLM: analyze(buildAnalysisPrompt(redacted, nonce))
  end
  GSB-->>S: Reputation verdicts (or unavailable fallback)
  LLM-->>S: Structured ModelOpinion JSON (or 1 retry / fallback)
  S->>Core: fuse(deterministic, { reputation, modelOpinion })
  S->>Core: locateEvidenceSpans() & optional translateExplanation()
  S-->>C: FinalResponse (schemaVersion: 1, Cache-Control: no-store)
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

- **Floor Rules (Never Overridden Downward):** Safe Browsing `"listed"` -> `"critical"`; `hardFloor` rules (`CRED-OTP-SHARE-REQUEST`, `CRED-PIN-CVV-PASSWORD`, `CRED-REMOTE-ACCESS-APP`, `PAY-UPI-PIN-TO-RECEIVE`, `PAY-QR-TO-RECEIVE`) -> `"likely"`; `>= 3` of `{ AUTH, FEAR, SECR, PAY }` -> `"critical"`; `PAY-ADVANCE-FEE` + `{ ACT, CHAN, RWD }` -> `"likely"`; `AUTH` + `FEAR` + `ACT` + non-brand link -> `"likely"`; `INJ-PROMPT-OVERRIDE` -> minimum `"caution"`, escalating to `"likely"` (`COMBO-INJECTION-WITH-RISK`) when any non-`NEG` companion risk finding is present.
- **Cap Rules (Prevent Over-Escalation):** No non-NEG / suspicious URL / reputation hit -> `"low"`; score `< 15` with no floor -> `"caution"`; otherwise `"critical"`.
- **Why the Model Cannot Override Floor or Cap:** External LLMs are untrusted advisory inputs susceptible to prompt injection or hallucination. Floor/cap bounds guarantee high-confidence scam signals are never downgraded and benign notices are never falsely escalated.
