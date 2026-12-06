# Accessibility

> **Purpose:** Document WCAG 2.1 AA compliance choices, design tokens, multilingual Devanagari support, Simple Mode, Read Aloud, keyboard navigation, and automated checks for AI Scam Shield.

## Typography, Colour & Contrast (`src/styles/`)

- **Fonts:** Self-hosted `Atkinson_Hyperlegible_Next` (Latin legibility) paired with lazy `Noto_Sans_Devanagari` (`subsets: ["devanagari"]`, `preload: false`, `display: "swap"`) in [src/app/layout.tsx](../src/app/layout.tsx). Base size is `18px` (`1.6` line-height in English, `1.7` line-height for `html[lang="hi"]` / `html[lang="mr"]` so Devanagari matras do not clip).
- **Colour, Light Theme & Forced Colors:** `color-scheme: light` with warm off-white surface (`#F7F8FA`), white cards (`#FFFFFF`), dark charcoal text (`#1B1F24`), slate secondary text (`#444C57`), and interactive borders (`#767E89`) meeting WCAG AA contrast (`>= 4.5:1` for text, `>= 3.0:1` for interactive controls). Includes `@media (forced-colors: active)` system-color borders/outlines in [src/app/globals.css](../src/app/globals.css) for meter bars, `<mark>` highlights, focus rings, and pressed buttons.
- **Zero Color-Only Meaning:** Low concern uses `InfoCircleIcon` (never a green checkmark), `caution` uses `InfoCircleIcon`, `likely` uses `AlertTriangleIcon`, and `critical` uses `AlertOctagonIcon` plus solid `#8B1010` badge accents. The 6-row tactic meter pairs segmented bars with explicit text badges (`Not seen`, `Some signs`, `Strong signs`).
- **Automated Token Verification:** [tests/unit/styles/contrast.test.ts](../tests/unit/styles/contrast.test.ts) checks WCAG AA contrast ratios across every token pair in [src/styles/contrast.ts](../src/styles/contrast.ts).

## Multilingual UI, Simple Mode & Read Aloud

- **Static Dictionaries & Machine Translation Notice:** Static UI strings, steps, findings, and family share templates are provided in English (`en`), Hindi (`hi`), and Marathi (`mr`). **Hindi and Marathi static dictionaries are machine-drafted and awaiting native speaker review** (exported in [docs/i18n-review.md](i18n-review.md)). Runtime English fallbacks tag `lang="en"`, and `"Advisory provided by Google"` renders literally with `lang="en"`.
- **Simple View (`mode="simple"`):** Narrows container to `760px`, raises base text to `20px` (`1.7` line-height), sizes action buttons to `56px`, reduces action steps to <= 3 (**Do this first**), limits reasons to top 3 with quotes collapsed, collapses the highlighted message card, hides TacticMeter, and collapses non-flagged links.
- **Read Aloud (`useReadAloud`):** Uses the browser's `SpeechSynthesis` API with voice matching (`en`, `hi`, `mr`, listening to `voiceschanged`) to read only verdict + subtitle + top 3 steps, hiding the control cleanly when unsupported or no voice matches.

## Keyboard, Focus & Screen-Reader Behaviour

- **Landmarks & Skip Link:** Single `<h1>` per view, `<header>`, `<main id="main" tabIndex={-1}>`, and `<footer>`, plus a `"Skip to main content"` link visible on `:focus`.
- **High-Contrast Focus Rings:** `3px solid #0B57D0` outline (`Highlight` in forced-colors mode) across navigation links, Language `<select>`, `"Simple view"` toggle, form controls, chips, radios, disclosures, and buttons (`>= 44px` tap targets).
- **Live Regions & Focus Transitions:** Loading uses `role="status"`; validation/errors use `role="alert"`; transitioning to results focuses `#verdict-heading` `<h1>`; situation chips announce step updates politely; `"Translating the explanation..."` uses polite status without stealing focus; `<mark>` spans include screen-reader `"Warning {n}:"` prefixes linking to `#flag-{n}`.

## Automated Verification & Honest Limitations

- **Automated (`tests/e2e/`):** Playwright + `@axe-core/playwright` verifies 0 WCAG AA violations across `idle`, `critical`, `low`, `degraded`, `loading`, `400 too-long`, `429`, timeout/abort, network failure, `hi`, `mr`, Simple Mode, and `forced-colors: active` emulation, plus `320px` and `200%` zoom checks with zero overlap or horizontal overflow.
- **Manual Testing Not Yet Executed:** Manual verification with physical screen readers (NVDA, VoiceOver, TalkBack) has not yet been performed; see [docs/MANUAL-A11Y-TEST.md](MANUAL-A11Y-TEST.md) for the scripted procedure and sign-off table.
