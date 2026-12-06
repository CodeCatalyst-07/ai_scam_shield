import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("home page baseline", () => {
  test("renders landmarks, passes axe-core, supports keyboard skip link, and works at 320px", async ({
    page,
    request,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });

    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["x-powered-by"]).toBeUndefined();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();

    const headings = page.getByRole("heading", { level: 1 });
    await expect(headings).toHaveCount(1);
    await expect(headings.first()).toHaveText("AI Scam Shield");

    await expect(
      page.getByText("This is guidance, not a guarantee. Not for commercial use."),
    ).toBeVisible();

    // Keyboard-only check for skip link -> moves focus into <main id="main-content">
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    // Zero axe-core accessibility violations
    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations).toEqual([]);

    // No horizontal overflow at 320px width and 200% zoom equivalent (640px)
    for (const width of [320, 640]) {
      await page.setViewportSize({ width, height: 640 });
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasHorizontalOverflow).toBe(false);
    }

    // Live health endpoint responds cleanly on the built server
    const healthResponse = await request.get("/api/health");
    expect(healthResponse.status()).toBe(200);
    expect(healthResponse.headers()["cache-control"]).toBe("no-store");
    const healthJson = (await healthResponse.json()) as {
      status: string;
      services: { jarvis: boolean; safeBrowsing: boolean; gemini: boolean };
    };
    expect(healthJson.status).toBe("ok");
    expect(typeof healthJson.services.jarvis).toBe("boolean");
    expect(typeof healthJson.services.safeBrowsing).toBe("boolean");
    expect(typeof healthJson.services.gemini).toBe("boolean");

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
