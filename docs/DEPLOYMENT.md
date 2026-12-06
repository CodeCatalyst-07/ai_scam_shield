# Deployment Guide (Vercel Hobby)

This checklist prepares AI Scam Shield for deployment on **Vercel Hobby**.

## Prerequisites

- Repository pushed to GitHub (`main` only; see [docs/REPO-SETTINGS.md](./REPO-SETTINGS.md) for recommended GitHub UI branch ruleset and Dependabot settings).
- `npm run check` passing locally and in GitHub Actions CI.
- Note: `npm run build` succeeds with no environment variables configured, and all external integrations degrade gracefully when keys are absent.

## Vercel Deployment Checklist

1. **Import the GitHub repository**
   - Log in to Vercel and click **Add New... -> Project**.
   - Import the `AI Scam Shield` GitHub repository.
   - Framework Preset should auto-detect **Next.js**.
   - Confirm Node.js version matches `.nvmrc` / `package.json` `engines.node` (`26.x`).

2. **Optional: Set Serverless Function Region to Mumbai (`bom1`)**
   - To minimize latency for users in India, open **Project Settings -> Functions -> Function Region** in the Vercel Dashboard and select **Mumbai (`bom1`)**. (This setting lives in the Vercel dashboard so no region lock is hardcoded in repository config.)

3. **Configure Environment Variables**
   - In Vercel Project Settings -> **Environment Variables**, add the variables defined in `.env.example`:
     - `JARVISLABS_API_KEY` (optional at build time; required when using Jarvis Labs Gemma)
     - `JARVISLABS_BASE_URL` (default: `https://models.jarvislabs.net/v1`)
     - `JARVISLABS_MODEL` (default: `gemma-4-31b-it`)
     - `GOOGLE_SAFE_BROWSING_API_KEY` (optional; enables Safe Browsing lookup)
     - `GEMINI_API_KEY` (optional; enables Gemini fallback/translation)
     - `GEMINI_MODEL` (default: `gemini-3.5-flash-lite`)
     - `LLM_PROVIDER` (`jarvis` or `gemini`, default: `jarvis`)
     - `LLM_FALLBACK_PROVIDER` (`none`, `jarvis`, or `gemini`)
     - `LLM_TIMEOUT_MS` (default: `20000`)
     - `MAX_INPUT_CHARS` (default: `5000`)
     - `MAX_URLS` (default: `10`)
   - Never add `NEXT_PUBLIC_` to any API key or secret.

4. **Redeploy after changing environment variables**
   - Vercel does not automatically apply newly added or edited environment variables to an already-built deployment. Trigger a **Redeploy** from the **Deployments** tab after saving env vars.

5. **Verify Deployment Protection is OFF for Production**
   - Go to Vercel Project Settings -> **Deployment Protection**.
   - Ensure Vercel Authentication / Password Protection is **disabled** for the production URL so judges, users, and the automated smoke test can reach `/api/health` and `/` publicly.

6. **Run the Smoke Workflow**
   - In GitHub -> **Actions** -> **Smoke Check** (`.github/workflows/smoke.yml`), click **Run workflow**.
   - Enter the production base URL (for example, `https://your-app.vercel.app`).
   - Note: The smoke workflow probes both `GET /api/health` (verifying `status: "ok"`, `version`, and short `commit`) and `POST /api/analyze` with one canned benign message (consuming 1 live LLM call if keys are configured).

## Pre-Judging Checklist

1. **Before event:** Confirm production `/` loads cleanly over HTTPS with security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `nosniff`), `/api/health` returns `200` with `services` showing expected `true` flags and short `commit`, and `Smoke Check` passes cleanly.
2. **During judging:** Monitor Vercel logs/usage; degraded fallbacks keep core deterministic scoring active even if a provider hits temporary rate limits.
3. **After event — Key Rotation:** Rotate `JARVISLABS_API_KEY`, `GOOGLE_SAFE_BROWSING_API_KEY`, and `GEMINI_API_KEY` in your provider consoles, update any retained deployment secrets, and revoke old keys.
