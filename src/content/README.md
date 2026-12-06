# `src/content`

Static localized UI copy, rule explanations, action steps, and note dictionaries (`en`, `hi`, `mr`) plus lazy bundle loaders (`loader.ts`).

Dependency rule: keep `src/content/` pure data/types (may import types from `@/core`, `@/contracts`, and `@/config`; never import components, providers, services, or `src/app`).
