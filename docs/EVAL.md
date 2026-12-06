# Evaluation

> **Purpose:** Document offline accuracy, safety, redaction, and latency benchmarks for AI Scam Shield's detection and advice pipeline.

## Planned Scope (Future Phases)

- Precision/recall across curated India-first scam and benign message fixtures (`tests/fixtures/`).
- Deterministic rule vs. fused verdict comparison and floor/cap invariant checks.
- PII redaction verification prior to external LLM calls.
- Graceful degradation behavior when external providers are unconfigured, timed out, or unavailable.

Coming in a later phase.
