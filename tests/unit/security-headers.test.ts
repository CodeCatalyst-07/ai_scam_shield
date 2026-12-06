import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

describe("security configuration", () => {
  it("disables the X-Powered-By header", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("configures required security headers for all routes", async () => {
    expect(typeof nextConfig.headers).toBe("function");
    const rules = (await nextConfig.headers?.()) ?? [];

    const globalRule = rules.find((rule) => rule.source === "/:path*");
    expect(globalRule).toBeDefined();

    const headerMap = new Map(
      (globalRule?.headers ?? []).map((header) => [header.key.toLowerCase(), header.value]),
    );

    expect(headerMap.get("x-content-type-options")).toBe("nosniff");
    expect(headerMap.get("referrer-policy")).toBe("no-referrer");
    expect(headerMap.get("cross-origin-opener-policy")).toBe("same-origin");

    const permissionsPolicy = headerMap.get("permissions-policy") ?? "";
    expect(permissionsPolicy).toContain("camera=()");
    expect(permissionsPolicy).toContain("microphone=()");
    expect(permissionsPolicy).toContain("geolocation=()");

    const csp = headerMap.get("content-security-policy") ?? "";
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
  });
});
