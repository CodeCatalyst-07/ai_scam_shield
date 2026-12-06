<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## AI Scam Shield Repo Rules

- `src/core` must stay framework-free and pure: never import `next`, `react`, `src/providers`, `src/app`, or `src/config`.
- No mutating globals, `Math.random()`, `Date.now()` (inject `now: () => Date`), or `console` in `src/core`.
- Keep rules, brands, shorteners, channels, and advice as typed data modules, not scattered conditionals.
- Never make live API calls or commit real keys/user messages in tests; everything runs offline.
- Never log raw user input text; pass redacted text only to models or reports.
- Never use certainty claims (`"safe"`, `"guaranteed"`, `"100%"`, `"definitely a scam"`) in user-facing strings.
- Run `npm run check` (lint, typecheck, unit tests, build) and `npm run test:coverage` before finishing.
