# Architecture

> **Status:** Scaffolding skeleton. Domain modules and provider adapters will be implemented in later phases.

## Purpose

This document describes the planned layered architecture of AI Scam Shield, the strict dependency boundary around domain logic, and the end-to-end analysis pipeline.

## Planned Layers

1. **Core (`src/core/`)**
   Pure, framework-free TypeScript domain logic and interfaces (`ports`, `schemas`, `normalise`, `rules`, `url`, `email`, `redact`, `fuse`, `advice`). All modules in `src/core/` operate exclusively on typed data structures and must remain testable offline without Next.js, React, or network access.

2. **Providers (`src/providers/`)**
   Thin adapters implementing the interfaces defined in `src/core/` (`ports`). Planned adapters cover primary LLM inference via Jarvis Labs (Gemma 4 31B IT), Google Gemini API (fallback LLM and translation), and Google Safe Browsing API for URL reputation checks.

3. **Application (`src/app/` and `src/components/`)**
   Thin Next.js App Router pages, UI components, and API route handlers. Route handlers validate input, orchestrate domain/provider calls, and map results to HTTP responses without embedding business logic. Configuration lives in `src/config/`.

## Dependency Rule

`src/core/` must never import from `next`, `react`, `react-dom`, `src/providers/`, `src/app/`, or `src/components/`. This boundary is enforced at lint time via ESLint `no-restricted-imports` in `eslint.config.mjs` and verified in unit tests (`tests/unit/architecture-boundary.test.ts`).

## Planned Data Flow

When a user submits a suspicious message, link, or email in later phases, the stateless server pipeline will execute:

1. **Normalisation & Rules (`normalise` -> `rules`):** Canonicalise text, extract URLs and email signals, and run deterministic India-first scam heuristics.
2. **URL Reputation Checks (`url` -> Safe Browsing):** Check extracted URLs (bounded by `MAX_URLS`) against Google Safe Browsing when configured.
3. **PII Redaction (`redact`):** Strip sensitive personal identifiers (phone numbers, OTPs, account numbers, UPI IDs where appropriate) before sending text to any external LLM.
4. **LLM Assessment (`llm`):** Invoke the configured LLM provider (Jarvis Labs Gemma 4 31B IT or Gemini fallback) within `LLM_TIMEOUT_MS` for structured explanation and classification.
5. **Floor / Cap Fusion (`fuse`):** Combine deterministic rule scores, URL reputation hits, and LLM assessment using explicit floor/cap rules so deterministic high-confidence scam signals cannot be overridden downward by an LLM.
6. **Actionable Advice (`advice`):** Generate plain-language explanations and India-first next steps (such as relevant cybercrime reporting channels).
