# Manual Accessibility Test Script

> **Note:** This checklist is a repeatable manual verification script for human testers using screen readers and keyboard-only navigation. Do not treat this template as a record that manual screen-reader testing has already been performed.

## Prerequisites

- Build and start the production app (`npm run build && npm run start`).
- Test keyboard navigation without a mouse, plus at least one screen reader (NVDA on Chrome/Edge Windows, VoiceOver on macOS Safari, or TalkBack on Android Chrome).

## Test Script

1. **Skip Link & Landmarks (Idle Page)**
   - Press `Tab` once from the top of the page.
   - **Expected:** `"Skip to main content"` link appears clearly inside the top-left viewport with a thick focus ring.
   - Press `Enter`.
   - **Expected:** Focus moves directly into `<main id="main">`; `<header>`, `<main>`, and `<footer>` landmarks are announced cleanly.
2. **Header Language & Simple View Controls**
   - `Tab` to `"Language"` (`<select>`). Change selection to `हिन्दी` (`hi`), then `मराठी` (`mr`), then back to `English` (`en`).
   - **Expected:** Static headings, labels, sample chips, and `<html lang="...">` update immediately without page reload; focus stays on the select control.
   - `Tab` to `"Simple view"` toggle button and press `Space` or `Enter`.
   - **Expected:** Button announces `pressed` (`aria-pressed="true"`), page narrows cleanly to a single column, and body font enlarges cleanly.
3. **Form Validation & Example Chips**
   - Press `"Check this"` with an empty message box.
   - **Expected:** Error alert (`role="alert"`) announces cleanly, `aria-invalid="true"` is set, and focus returns to the textarea without making any network request.
   - Activate `"Bank KYC SMS"` example chip, then `"Check this"`.
   - **Expected:** Loading card announces `"Checking this message"` via `aria-live="polite"`.
4. **Verdict, Read Aloud & Situation Action Plan**
   - Wait for results to load.
   - **Expected:** Focus moves automatically to the single `<h1>` verdict heading; `"Read aloud"` button (when browser speech voices exist) toggles speech smoothly without reading the user's pasted text.
   - Activate `"Sent money"` under `"Have you already done any of these?"`.
   - **Expected:** Polite live region announces that action steps were updated; step 1 shows `"Start here"` (or `"Do this first"` in Simple view); `Call 1930` link uses `tel:1930`.
5. **Evidence Highlighting & Translation Toggle (when AI summary exists)**
   - Navigate through highlighted `<mark>` phrases in `"What we checked"`.
   - **Expected:** Each phrase announces screen-reader prefix `"Warning N:"` and links cleanly via `[N]` to `#flag-N`.
   - Switch Language to `हिन्दी` (`hi`) on a result with an AI summary.
   - **Expected:** Only the AI explanation updates after translation arrives (showing `"Machine-translated"` and `"Show original English"` disclosure); verdict, risk badge, and rule findings stay unchanged.
6. **High Contrast / Forced Colors**
   - Enable Windows High Contrast / Chrome `forced-colors: active`.
   - **Expected:** Tactic meter bars, highlighted marks, buttons, and chips remain clearly outlined and legible.

## Test Results Table (To Be Filled by Tester)

| Step                                       | Environment (OS / Browser / Screen Reader) | Result (`Pass` / `Fail` / `N/A`) | Notes |
| ------------------------------------------ | ------------------------------------------ | -------------------------------- | ----- |
| 1. Skip link & landmarks                   |                                            |                                  |       |
| 2. Language `<select>` & Simple toggle     |                                            |                                  |       |
| 3. Form validation & loading region        |                                            |                                  |       |
| 4. Verdict focus, Read aloud & chips       |                                            |                                  |       |
| 5. Evidence marks & Gemini translation     |                                            |                                  |       |
| 6. Forced colors (`forced-colors: active`) |                                            |                                  |       |
