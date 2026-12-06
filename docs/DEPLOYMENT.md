# Deployment Guide (Vercel Hobby)

This checklist prepares AI Scam Shield for deployment on **Vercel Hobby**.

## Prerequisites

- Repository pushed to GitHub.
- `npm run check` passing locally and in GitHub Actions CI.
- Note: `npm run build` succeeds with no environment variables configured, and all external integrations degrade gracefully when keys are absent.

## Vercel Deployment Checklist

1. **Import the GitHub repository**
   - Log in to Vercel and click **Add New... -> Project**.
   - Import the `AI Scam Shield` GitHub repository.
   - Framework Preset should auto-detect **Next.js**.
   - Confirm Node.js version matches `.nvmrc` / `package.json` `engines.node` (`26.x`).

2. **Configure Environment Variables**
   - In Vercel Project Settings -> **Environment Variables**, add the variables defined in `.env.example`:
     - `JARVISLABS_API_KEY` (optional at build time; required when using Jarvis Labs Gemma)
     - `JARVISLABS_BASE_URL` (default: `https://models.jarvislabs.net/v1`)
     - `JARVISLABS_MODEL` (default: `gemma-4-31b-it`)
     - `GOOGLE_SAFE_BROWSING_API_KEY` (optional; enables Safe Browsing lookup)
     - `GEMINI_API_KEY` (optional; enables Gemini fallback/translation)
     - `GEMINI_MODEL` (default: `gemini-3-flash-preview`)
     - `LLM_PROVIDER` (`jarvis` or `gemini`, default: `jarvis`)
     - `LLM_TIMEOUT_MS` (default: `20000`)
     - `MAX_INPUT_CHARS` (default: `5000`)
     - `MAX_URLS` (default: `10`)
   - Never add `NEXT_PUBLIC_` to any API key or secret.

3. **Redeploy after changing environment variables**
   - Vercel does not automatically apply newly added or edited environment variables to an already-built deployment. Trigger a **Redeploy** from the **Deployments** tab after saving env vars.

4. **Verify Deployment Protection is OFF for Production**
   - Go to Vercel Project Settings -> **Deployment Protection**.
   - Ensure Vercel Authentication / Password Protection is **disabled** for the production URL so judges, users, and the automated smoke test can reach `/api/health` and `/` publicly.

5. **Run the Smoke Workflow**
   - In GitHub -> **Actions** -> **Smoke Check** (`.github/workflows/smoke.yml`), click **Run workflow**.
   - Enter the production base URL (for example, `https://your-app.vercel.app`).
   - Confirm the workflow receives HTTP 200 and `{ "status": "ok", ... }` from `/api/health`.
