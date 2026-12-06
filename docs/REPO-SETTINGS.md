# Recommended GitHub Repository Settings

This repository is maintained directly by the project owner via direct commits to `main`. Apply the following settings in **GitHub Repository Settings** without adding blocking PR gates.

## 1. Branch Ruleset (`main`)

In **Settings -> Rules -> Rulesets -> New branch ruleset**:

- **Ruleset Name:** `protect-main`
- **Enforcement Status:** `Active`
- **Target Branches:** Include default branch (`main`)
- **Rules enabled:**
  - `Restrict deletions` (ON)
  - `Block force pushes` (ON)
- **Rules explicitly left OFF:**
  - `Require a pull request before merging` (OFF — project pushes directly to `main`)
  - `Require status checks to pass` (OFF — CI runs on every push without blocking direct maintenance)

## 2. General Pull Request & Merge Hygiene

In **Settings -> General -> Pull Requests**:

- Enable **Automatically delete head branches** so any temporary or Dependabot branch is cleaned up immediately on close/merge.

## 3. Dependabot Policy

Configured declaratively in [`.github/dependabot.yml`](../.github/dependabot.yml):

- **Ecosystems:** `npm` and `github-actions` (`directory: "/"`)
- **Schedule:** `monthly` (limit `3` open PRs per ecosystem)
- **Grouping:** Single `minor-and-patch` group per ecosystem (`chore(deps)` prefix)
- **Semver Majors:** Explicitly ignored and reviewed manually so toolchain-breaking upgrades (such as TypeScript 7) never open broken PRs.

## 4. Repository About Metadata (Suggested)

- **Description:** `AI Scam Shield: calm, offline-first digital scam analyzer with deterministic heuristics, PII redaction, Google Safe Browsing & Gemini integration, and accessible multilingual Next.js UI.`
- **Topics:** `nextjs`, `typescript`, `cybersecurity`, `anti-scam`, `india`, `accessibility`, `wcag`, `gemini`, `safe-browsing`
