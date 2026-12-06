# Accessibility

> **Purpose:** Document WCAG 2.1 AA compliance goals, design tokens, keyboard navigation patterns, and automated accessibility checks for AI Scam Shield.

## Baseline Standards (Phase 2.0)

- Document language declared (`<html lang="en">`).
- Visible-on-focus `"Skip to main content"` link targeting `<main id="main-content">`.
- Semantic landmarks (`<header>`, `<main>`, `<footer>`) and a single `<h1>` heading.
- Clear `:focus-visible` outlines using high-contrast focus tokens.
- No color-only conveyance of meaning; semantic risk color pairs (`low`, `caution`, `likely`, `critical`) defined in `src/styles/tokens.css`.
- Responsive layout verified from 320px viewport width up to 200% zoom without horizontal overflow or layout shift.

## Automated Verification

- Playwright + `@axe-core/playwright` runs on every CI build (`tests/e2e/home.spec.ts`) and must report zero accessibility violations.

## Future Phases

- Accessible form controls, ARIA live regions for async analysis states, accessible risk-verdict badges/cards, and screen-reader testing will be documented here as the analyzer UI is built.
