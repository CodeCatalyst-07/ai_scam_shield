# `src/services`

Stateless server orchestration layer: `createAnalyzeService` (core deterministic pipeline + parallel Safe Browsing & LLM calls + response assembly), `createAnalyzeHttpHandler` + `httpGuards` (`Origin`/`Referer` and streaming byte caps), `llmOrchestrator` fallback, `translate` (Gemini with placeholder protection), salted `InMemoryRateLimiter`, and allowlist-only `createLogger`.

Dependency rule: never import `next`, `react`, `src/app`, or `src/components`.
