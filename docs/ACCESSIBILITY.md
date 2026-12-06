# Accessibility

> **Purpose:** Document WCAG 2.1 AA compliance choices, design tokens, keyboard navigation patterns, screen-reader affordances, and automated accessibility checks for AI Scam Shield.

## Typography, Colour & Contrast (`src/styles/`)

- **Font:** Self-hosted `Atkinson_Hyperlegible_Next` loaded via `next/font/google` in [src/app/layout.tsx](../src/app/layout.tsx), designed specifically for low-vision character legibility, paired with `18px` base size and `1.6` body line-height.
- **Colour & Light Theme:** `color-scheme: light` with warm off-white page surface (`#F7F8FA`), white cards (`#FFFFFF`), dark charcoal text (`#1B1F24`), slate secondary text (`#444C57`), and interactive borders (`#767E89`) meeting WCAG AA contrast (`>= 4.5:1` for text, `>= 3.0:1` for interactive UI controls).
- **Zero Color-Only Meaning:** Every risk state (`low`, `caution`, `likely`, `critical`) combines distinct icons (`CheckCircleIcon`, `InfoCircleIcon`, `AlertTriangleIcon`, `AlertOctagonIcon`), explicit text labels/badges, and solid `#8B1010` badge accents on critical results. The 6-row tactic meter pairs segmented bars with text badges (`Not seen`, `Some signs`, `Strong signs`).
- **Automated Token Verification:** [tests/unit/styles/contrast.test.ts](../tests/unit/styles/contrast.test.ts) asserts WCAG AA contrast ratios across every foreground/background pair in [src/styles/contrast.ts](../src/styles/contrast.ts).

## Keyboard, Focus & Screen-Reader Behaviour

- **Landmarks & Skip Link:** Single `<h1>` per view (`AnalyzerForm` hero heading on idle/loading, `VerdictCard` heading on results, error heading on failure), `<header>`, `<main id="main" tabIndex={-1}>`, and `<footer>`, plus a `"Skip to main content"` link visible on `:focus`.
- **High-Contrast Focus Rings:** `3px solid #0B57D0` outline with `2px` offset and white inner shadow gap across buttons, chips, segmented radios, inputs, details disclosures, and links.
- **State-Transition Focus & ARIA Live Regions:**
  - Loading indicator uses `role="status"` + `aria-live="polite"`.
  - Character counter announces near-limit status calmly without spamming every keystroke.
  - Validation and API error boxes use `role="alert"` (`aria-invalid` + `aria-describedby` on the input textarea) and retain user text.
  - Transitioning to results moves focus programmatically to the `#verdict-heading` `<h1>`.
  - Switching a situation chip updates the ordered action steps immediately and announces changes via a polite live region.
  - Highlighted text spans (`<mark>`) include screen-reader-only `"Warning {n}:"` prefixes and clickable superscript links (`#flag-{n}`) pointing directly to matching explanation cards.
- **Touch Targets & Motion:** Buttons (`48px` / `56px`), chips (`44px`), and segmented radio pills (`44px`) respect touch sizing; `@media (prefers-reduced-motion: reduce)` disables non-essential motion, and high-contrast toggle state changes avoid muddy intermediate color interpolation.

## Automated Verification

- **Playwright + `@axe-core/playwright` (`tests/e2e/home.spec.ts`, `tests/e2e/analyzer.spec.ts`):**
  - Verifies 0 axe-core WCAG AA violations across `idle`, `critical`, `low`, `degraded` (`model_unavailable`), and `429` error states.
  - Executes full keyboard-only submission (`Bank KYC SMS` -> `Check this` -> verdict focus -> `"Sent money"` helpline link -> `"Edit and check again"`).
  - Verifies zero horizontal overflow at `320px` mobile width and `640px` (`200%` zoom equivalent) on both initial and result screens.
