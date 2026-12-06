import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const PORT = 3107;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.join(process.cwd(), "docs", "screenshots");

function readFixture(name) {
  return fs.readFileSync(path.join(process.cwd(), "tests/fixtures/api", name), "utf8");
}

async function waitForServerReady(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const server = spawn("npm", ["run", "start", "--", "-H", "127.0.0.1", "-p", String(PORT)], {
    stdio: "ignore",
    detached: false,
  });

  const browser = await chromium.launch();

  try {
    await waitForServerReady(BASE_URL);

    // 1. Idle state (desktop 1280x900)
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts?.ready);
    await page.screenshot({ path: path.join(OUT_DIR, "idle.png"), fullPage: false });

    // 2. Loading state (desktop 1280x900)
    let releasePending;
    await page.route("**/api/analyze", async (route) => {
      await new Promise((resolve) => {
        releasePending = resolve;
      });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: readFixture("critical.json"),
      });
    });

    await page.getByRole("button", { name: "Bank KYC SMS" }).click();
    await page.getByRole("button", { name: "Check this" }).click();
    await page.getByRole("heading", { level: 2, name: "Checking this message" }).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, "loading.png"), fullPage: false });
    if (releasePending) releasePending();

    // 3. Critical result (desktop 1280x900)
    await page
      .getByRole("heading", { level: 1, name: "Almost certainly a scam" })
      .waitFor();
    await page.getByRole("button", { name: "Sent money" }).click();
    await page.screenshot({ path: path.join(OUT_DIR, "critical.png"), fullPage: true });

    // 4. Low risk result (desktop 1280x900)
    await page.unroute("**/api/analyze");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: readFixture("low.json"),
      });
    });
    await page.getByRole("button", { name: "Check another message" }).click();
    await page.getByRole("button", { name: "Legitimate bank notice" }).click();
    await page.getByRole("button", { name: "Check this" }).click();
    await page.getByRole("heading", { level: 1, name: "Low concern" }).waitFor();
    await page.screenshot({ path: path.join(OUT_DIR, "low.png"), fullPage: true });

    await context.close();

    // 5. Mobile critical view (390x844)
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: readFixture("critical.json"),
      });
    });
    await mobilePage.goto(BASE_URL, { waitUntil: "networkidle" });
    await mobilePage.evaluate(() => document.fonts?.ready);
    await mobilePage.getByRole("button", { name: "Bank KYC SMS" }).click();
    await mobilePage.getByRole("button", { name: "Check this" }).click();
    await mobilePage
      .getByRole("heading", { level: 1, name: "Almost certainly a scam" })
      .waitFor();
    await mobilePage.screenshot({
      path: path.join(OUT_DIR, "mobile-critical.png"),
      fullPage: true,
    });
    await mobileContext.close();
  } finally {
    await browser.close();
    server.kill("SIGTERM");
  }
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
  process.exit(1);
});
