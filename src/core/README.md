# `src/core`

Framework-free domain logic to be implemented in later phases:

- `normalise`: text and URL canonicalisation
- `rules`: deterministic India-first scam heuristics
- `url`: URL extraction and structural checks
- `email`: email header/sender signal extraction
- `redact`: PII redaction before external LLM calls
- `fuse`: floor/cap risk score fusion across signals
- `advice`: context-aware next-step guidance
- `schemas`: Zod domain schemas
- `ports`: TypeScript interfaces for external providers

Dependency rule: files in `src/core/` must never import from `next`, `react`, `react-dom`, `src/providers`, `src/app`, or `src/components`.
