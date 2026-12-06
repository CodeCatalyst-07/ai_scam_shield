import { describe, expect, it } from "vitest";
import { extractEntities } from "@/core/text/extract";
import { normalizeText } from "@/core/text/normalize";

describe("entity extraction", () => {
  it("extracts standard, defanged, www, and bare-domain URLs without trailing punctuation", () => {
    const raw =
      "Visit https://example.com/login, hxxps://sbi[.]example/kyc! Also bit.ly/abc123?x=1 and www.hdfcbank.com.";
    const norm = normalizeText(raw);
    const entities = extractEntities(norm, raw, 10);

    expect(entities.totalUrlsFound).toBe(4);
    expect(entities.urlsTruncated).toBe(false);
    expect(entities.urls.map((u) => u.value)).toEqual([
      "https://example.com/login",
      "hxxps://sbi[.]example/kyc",
      "bit.ly/abc123?x=1",
      "www.hdfcbank.com",
    ]);

    for (const url of entities.urls) {
      expect(raw.slice(url.span.start, url.span.end).toLowerCase()).toBe(url.value);
    }
  });

  it("caps extracted URLs at maxUrls and marks urlsTruncated", () => {
    const raw = "https://a.example https://b.example https://c.example";
    const norm = normalizeText(raw);
    const entities = extractEntities(norm, raw, 2);

    expect(entities.urls).toHaveLength(2);
    expect(entities.totalUrlsFound).toBe(3);
    expect(entities.urlsTruncated).toBe(true);
  });

  it("extracts emails, Indian phones, UPI IDs, upi:// links, amounts, and brand mentions", () => {
    const raw =
      "SBI Alert: Pay ₹5,000 or Rs. 1,200 via upi://pay?pa=scam@okaxis&am=5000 or send to help@example.com / rahul@ybl. Call +91 98765 43210 or 1800-123-4567.";
    const norm = normalizeText(raw);
    const entities = extractEntities(norm, raw, 10);

    expect(entities.upiLinks.map((u) => u.value)).toEqual(["upi://pay?pa=scam@okaxis&am=5000"]);
    expect(entities.emails.map((e) => e.value)).toEqual(["help@example.com"]);
    expect(entities.upiIds.map((u) => u.value)).toEqual(["rahul@ybl"]);
    expect(entities.phones.map((p) => p.value)).toEqual(["+91 98765 43210", "1800-123-4567"]);
    expect(entities.amounts.map((a) => a.value)).toEqual(["₹5,000", "Rs. 1,200"]);
    expect(entities.brandMentions.map((b) => b.brandId)).toContain("sbi");
  });
});
