# Project Status (Phases 2.0 – 2.6)

|  Phase  | Focus                                    | Key Deliverables & Verification                                                                                                       |
| :-----: | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **2.0** | Pure Core & Rules Foundation             | Zero-dependency `src/core` engine, NFKC/homoglyph normalizer, regex PII redaction, URL/`tldts` checks, rule catalogue.                |
| **2.1** | Providers, API & Security Hardening      | `POST /api/analyze` & `/api/health`, Jarvis Labs Gemma + Gemini + Safe Browsing adapters, prompt-injection boundary, rate limiting.   |
| **2.2** | Accessible Light-Theme English UI        | Server shell + interactive analyzer, Verdict/ActionPanel/TacticMeter/WhyCards/LinksChecked, WCAG AA tokens, Playwright + `axe-core`.  |
| **2.3** | Code Quality & Initial Polish            | Deep module boundaries, copy safety checks, email SPF/DKIM/DMARC header inspection, ShareReport family message builder.               |
| **2.4** | Localization, Simple View & Read Aloud   | Route bundle budget (`npm run size`), `hi`/`mr` static copy, Gemini translation (`/api/translate`), Simple Mode, `SpeechSynthesis`.   |
| **2.5** | Evaluation, Security & Deploy Hardening  | 142-case golden suite + baseline guard, CSP-safe Zod v4 (`zodCsp.ts`), `knip` deadcode check, CI + smoke workflows, Vercel checklist. |
| **2.6** | Held-Out Integrity, Cleanup & Final Docs | Single `main` branch + Dependabot monthly policy, frozen 34-case held-out baseline, generalized rules, Mermaid architecture & demo.   |
