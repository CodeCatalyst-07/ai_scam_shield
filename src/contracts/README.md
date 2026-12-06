# `src/contracts`

Shared HTTP request/response Zod schemas and TypeScript DTOs (`AnalyzeRequestSchema`, `AnalyzeResponseSchema`, plus browser Zod CSP configuration `zodCsp.ts`).

Dependency rule: imports only `zod` and domain types from `@/core/types`; shared cleanly between API route handlers, services, tests, and client code without pulling server dependencies into the browser bundle.
