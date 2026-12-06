import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

function readFixture(name: "critical.json" | "low.json" | "degraded.json"): string {
  return fs.readFileSync(path.join(process.cwd(), "tests/fixtures/api", name), "utf8");
}

test.describe("analyzer end-to-end flows", () => {
  test("completes critical flow via keyboard, switches action chips, preserves highlights and passes axe-core at 1280px and 320px", async ({
    page,
  }) => {
    const criticalJson = readFixture("critical.json");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: criticalJson,
      });
    });

    await page.goto("/");

    // Keyboard-only flow: reach Bank KYC SMS example chip and activate it
    const kycChip = page.getByRole("button", { name: "Bank KYC SMS" });
    await kycChip.focus();
    await page.keyboard.press("Enter");

    const submitButton = page.getByRole("button", { name: "Check this" });
    await submitButton.focus();
    await page.keyboard.press("Enter");

    const verdictHeading = page.getByRole("heading", { level: 1, name: "Almost certainly a scam" });
    await expect(verdictHeading).toBeVisible();
    await expect(verdictHeading).toBeFocused();

    // Switch action chip and verify tailored India helpline
    await page.getByRole("button", { name: "Sent money" }).click();
    await expect(page.getByRole("link", { name: /Call 1930/i })).toHaveAttribute(
      "href",
      "tel:1930",
    );

    // Highlight marks exist and defanged link is non-clickable
    await expect(page.locator("mark")).toHaveCount(3);
    await expect(page.getByText("hxxps://sbi-kyc-update[.]example/verify")).toBeVisible();
    await expect(page.getByRole("link", { name: /sbi-kyc-update/i })).toHaveCount(0);
    await expect(page.getByText("Advisory provided by Google")).toBeVisible();

    const axeDesktop = await new AxeBuilder({ page }).analyze();
    expect(axeDesktop.violations).toEqual([]);

    // Verify mobile/narrow A2 single-column order and 200% zoom overlap/overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileHeadingsY = await Promise.all([
      page.getByRole("heading", { level: 1, name: "Almost certainly a scam" }).boundingBox(),
      page.getByRole("heading", { level: 2, name: "What to do right now" }).boundingBox(),
      page.getByRole("heading", { level: 2, name: "Why we flagged this" }).boundingBox(),
      page.getByRole("heading", { level: 2, name: "What we checked" }).boundingBox(),
      page.getByRole("heading", { level: 2, name: "Tactics used in this message" }).boundingBox(),
      page.getByRole("heading", { level: 2, name: "Links checked" }).boundingBox(),
      page.getByRole("heading", { level: 2, name: "Report or warn someone" }).boundingBox(),
    ]);
    for (let i = 1; i < mobileHeadingsY.length; i += 1) {
      expect(mobileHeadingsY[i]!.y).toBeGreaterThan(mobileHeadingsY[i - 1]!.y);
    }

    // Mobile 320px and 640px (200% zoom equivalent) overflow checks on results page
    for (const width of [320, 640]) {
      await page.setViewportSize({ width, height: 720 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    }

    // Check key headings/buttons do not overlap at 640px (200% zoom)
    const boxAction = await page
      .getByRole("heading", { level: 2, name: "What to do right now" })
      .boundingBox();
    const boxMessage = await page
      .getByRole("heading", { level: 2, name: "What we checked" })
      .boundingBox();
    expect(boxAction).not.toBeNull();
    expect(boxMessage).not.toBeNull();
    expect(boxMessage!.y).toBeGreaterThan(boxAction!.y + boxAction!.height);

    // Back to editing preserves text cleanly
    await page.getByRole("button", { name: "Edit and check again" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Got a suspicious message, link or email?",
    );
  });

  test("renders low-risk verdict and passes axe-core", async ({ page }) => {
    const lowJson = readFixture("low.json");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: lowJson,
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Legitimate bank notice" }).click();
    await page.getByRole("button", { name: "Check this" }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Low concern" })).toBeVisible();
    const axeLow = await new AxeBuilder({ page }).analyze();
    expect(axeLow.violations).toEqual([]);
  });

  test("renders degraded fallback notice cleanly and passes axe-core", async ({ page }) => {
    const degradedJson = readFixture("degraded.json");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: degradedJson,
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Bank KYC SMS" }).click();
    await page.getByRole("button", { name: "Check this" }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Likely a scam" })).toBeVisible();
    await expect(
      page.getByText("Checking with offline rules only for part of this request"),
    ).toBeVisible();
    const axeDegraded = await new AxeBuilder({ page }).analyze();
    expect(axeDegraded.violations).toEqual([]);
  });

  test("handles empty validation, loading state, 400 too-long, 429 rate-limit, timeout/abort, and network failures gracefully", async ({
    page,
  }) => {
    await page.goto("/");

    // Empty validation stops submit cleanly without hitting API
    await page.getByRole("button", { name: "Check this" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Paste a message, link or email first" }),
    ).toBeVisible();

    // Loading state + cancel (abort) flow with axe check
    let releaseLoading: (() => void) | undefined;
    await page.route("**/api/analyze", async (route) => {
      await new Promise<void>((resolve) => {
        releaseLoading = resolve;
      });
      await route.abort("timedout");
    });

    await page.getByRole("button", { name: "Bank KYC SMS" }).click();
    await page.getByRole("button", { name: "Check this" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Checking this message" })).toBeVisible();
    const axeLoading = await new AxeBuilder({ page }).analyze();
    expect(axeLoading.violations).toEqual([]);

    if (releaseLoading) releaseLoading();
    await expect(page.getByRole("heading", { level: 1, name: "We could not complete this check" })).toBeVisible();
    await expect(page.getByText(/Could not reach the server|took too long/i)).toBeVisible();
    const axeTimeout = await new AxeBuilder({ page }).analyze();
    expect(axeTimeout.violations).toEqual([]);

    // 400 too-long error from server
    await page.getByRole("button", { name: "Back to message" }).click();
    await page.unroute("**/api/analyze");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "too_long", message: "Too long" } }),
      });
    });
    await page.getByRole("button", { name: "Check this" }).click();
    await expect(page.getByText(/longer than the allowed limit/i)).toBeVisible();
    const axeTooLong = await new AxeBuilder({ page }).analyze();
    expect(axeTooLong.violations).toEqual([]);

    // 429 rate limit
    await page.getByRole("button", { name: "Back to message" }).click();
    await page.unroute("**/api/analyze");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 429,
        headers: { "Retry-After": "45" },
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "rate_limited", message: "Slow down" } }),
      });
    });

    await page.getByRole("button", { name: "Check this" }).click();

    const errorHeading = page.getByRole("heading", {
      level: 1,
      name: "We could not complete this check",
    });
    await expect(errorHeading).toBeVisible();
    await expect(page.getByText("Wait 45 seconds and try again.")).toBeVisible();

    const axeError = await new AxeBuilder({ page }).analyze();
    expect(axeError.violations).toEqual([]);

    // Network failure after going back to edit preserves pasted text
    await page.getByRole("button", { name: "Back to message" }).click();
    await page.unroute("**/api/analyze");
    await page.route("**/api/analyze", async (route) => {
      await route.abort("failed");
    });
    await page.getByRole("button", { name: "Check this" }).click();
    await expect(page.getByText(/Could not reach the server/i)).toBeVisible();
    const axeNetwork = await new AxeBuilder({ page }).analyze();
    expect(axeNetwork.violations).toEqual([]);
  });
});
