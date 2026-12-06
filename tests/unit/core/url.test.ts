import { describe, expect, it } from "vitest";
import { checkParsedUrl, damerauLevenshtein } from "@/core/url/checks";
import { defangUrl, parseUrl } from "@/core/url/parse";

function checkUrl(rawUrl: string): string[] {
  const parsed = parseUrl(rawUrl);
  return checkParsedUrl(parsed, { start: 0, end: rawUrl.length }).map((f) => f.ruleId);
}

describe("URL parsing and security checks", () => {
  it("defangs URLs cleanly and parses registrable domain with tldts", () => {
    const parsed = parseUrl("hxxps://sbi[.]secure-login[.]example/kyc?id=1");
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.registrableDomain).toBe("secure-login.example");
      expect(parsed.subdomain).toBe("sbi");
      expect(parsed.defangedUrl).toBe("hxxps://sbi[.]secure-login[.]example/kyc?id=1");
    }

    expect(defangUrl("https://example.com/path")).toBe("hxxps://example[.]com/path");
    expect(parseUrl("").ok).toBe(false);
    expect(parseUrl("http://[::1").ok).toBe(false);
  });

  it("detects brand subdomain, hyphenated brand, userinfo trick, punycode, visual swaps, and edit distance", () => {
    expect(checkUrl("https://sbi.secure-login.example")).toContain("URL-BRAND-SUBDOMAIN");
    expect(checkUrl("https://sbi-kyc-update.example")).toContain("URL-BRAND-HYPHEN");
    expect(checkUrl("https://bank.example@evil.example")).toContain("URL-USERINFO-TRICK");
    expect(checkUrl("https://xn--pple-43d.example")).toContain("URL-HOMOGLYPH-PUNYCODE");
    expect(checkUrl("https://arnazon.example")).toContain("URL-HOMOGLYPH-PUNYCODE");
    expect(checkUrl("https://amaz0n.example")).toContain("URL-HOMOGLYPH-PUNYCODE");
    expect(checkUrl("https://hdfcbnk.example")).toContain("URL-LOOKALIKE-EDIT-DISTANCE");
    expect(checkUrl("https://sb1.example")).toContain("URL-LOOKALIKE-EDIT-DISTANCE");
  });

  it("detects IP hosts, nonstandard ports, deep subdomains, long hosts, shorteners, TLDs, payloads, and risky schemes", () => {
    expect(checkUrl("https://192.0.2.1/login")).toContain("URL-IP-HOST");
    expect(checkUrl("https://login.example:8443/verify")).toContain("URL-NONSTANDARD-PORT");
    expect(checkUrl("https://a.b.c.d.evil.example/kyc")).toContain("URL-TOO-MANY-LABELS");
    expect(checkUrl(`https://${"a".repeat(52)}.example/login`)).toContain("URL-LONG-HOST");
    expect(checkUrl("https://bit.ly/abc123")).toContain("URL-SHORTENER");
    expect(checkUrl("https://promo-alert.xyz")).toContain("URL-SUSPICIOUS-TLD");
    expect(checkUrl("https://cdn.example/update.apk")).toContain("URL-RISKY-PAYLOAD");
    expect(checkUrl("https://cdn.example/invoice.pdf.exe")).toContain("URL-RISKY-PAYLOAD");
    expect(checkUrl("javascript:alert(1)")).toContain("URL-RISKY-SCHEME");
    expect(checkUrl("data:text/html,hello")).toContain("URL-RISKY-SCHEME");
    expect(checkUrl("upi://pay?pa=scam@okaxis&am=500")).toContain("URL-RISKY-SCHEME");
    expect(checkUrl("tel:+919876543210")).toContain("URL-RISKY-SCHEME");
  });

  it("does NOT fire lookalike checks on legitimate official brand domains including .bank.in", () => {
    const legitimateUrls = [
      "https://www.sbi.co.in/web/personal-banking",
      "https://retail.onlinesbi.sbi/retail/login.htm",
      "https://www.hdfcbank.com/",
      "https://www.amazon.in/gp/css/order-history",
      "https://hdfc.bank.in/personal",
      "https://www.hdfc.bank.in/",
      "https://icici.bank.in/login",
      "https://onlinesbi.sbi.bank.in/retail",
      "https://kotak.bank.in/",
      "https://pnb.bank.in/",
    ];

    for (const url of legitimateUrls) {
      const ruleIds = checkUrl(url);
      expect(ruleIds).not.toContain("URL-BRAND-SUBDOMAIN");
      expect(ruleIds).not.toContain("URL-BRAND-HYPHEN");
      expect(ruleIds).not.toContain("URL-HOMOGLYPH-PUNYCODE");
      expect(ruleIds).not.toContain("URL-LOOKALIKE-EDIT-DISTANCE");
      expect(ruleIds).toContain("URL-OFFICIAL-BRAND-DOMAIN");
    }
  });

  it("catches .bank.in lookalike tricks and userinfo spoofing", () => {
    expect(checkUrl("https://hdfc.bank.in.evil.example")).toContain("URL-BRAND-SUBDOMAIN");
    expect(checkUrl("https://hdfc-bank.in.example")).toContain("URL-BRAND-SUBDOMAIN");
    expect(checkUrl("https://hdfc.bank-in.example")).toContain("URL-BRAND-SUBDOMAIN");
    expect(checkUrl("https://sbi.bank.in@evil.example")).toContain("URL-USERINFO-TRICK");
  });

  it("computes Damerau-Levenshtein transpositions accurately", () => {
    expect(damerauLevenshtein("paytm", "paymt")).toBe(1);
    expect(damerauLevenshtein("sbi", "sbi")).toBe(0);
    expect(damerauLevenshtein("", "abc")).toBe(3);
  });
});
