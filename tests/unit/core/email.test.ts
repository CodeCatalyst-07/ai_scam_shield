import { describe, expect, it } from "vitest";
import { checkEmail } from "@/core/email/checks";
import { parseEmailHeaders } from "@/core/email/headers";

describe("email header parsing and checks", () => {
  it("unfolds folded headers and detects SPF, DKIM, DMARC failures, Reply-To mismatch, and display-name spoofing", () => {
    const raw = [
      'From: "SBI Customer Care" <alert-desk@gmail.com>',
      "Reply-To: collector@evil.example",
      "Return-Path: <bounce@evil.example>",
      "Authentication-Results: mx.example.net;",
      "  spf=fail smtp.mailfrom=evil.example;",
      "  dkim=fail header.d=evil.example;",
      "  dmarc=fail action=reject",
      "",
      "Please open statement.pdf.exe or password protected zip.",
    ].join("\n");

    const parsed = parseEmailHeaders(raw);
    expect(parsed.hasHeaders).toBe(true);
    expect(parsed.spf).toBe("fail");
    expect(parsed.dkim).toBe("fail");
    expect(parsed.dmarc).toBe("fail");

    const findings = checkEmail(parsed, raw);
    const ids = findings.map((f) => f.ruleId);

    expect(ids).toContain("EMAIL-SPF-FAIL");
    expect(ids).toContain("EMAIL-DKIM-FAIL");
    expect(ids).toContain("EMAIL-DMARC-FAIL");
    expect(ids).toContain("EMAIL-FROM-REPLYTO-MISMATCH");
    expect(ids).toContain("EMAIL-DISPLAYNAME-SPOOF");
    expect(ids).toContain("EMAIL-RISKY-ATTACHMENT-MENTION");

    for (const f of findings) {
      if (f.ruleId !== "EMAIL-RISKY-ATTACHMENT-MENTION") {
        expect(f.why.toLowerCase()).toContain("the headers you pasted show");
      }
    }
  });

  it("treats missing headers as unknown (not clean) and never throws on malformed or oversized input", () => {
    const plain = "Hello, just checking in on our meeting tomorrow.";
    const parsedPlain = parseEmailHeaders(plain);
    expect(parsedPlain.hasHeaders).toBe(false);
    expect(parsedPlain.spf).toBe("unknown");
    expect(parsedPlain.dkim).toBe("unknown");
    expect(parsedPlain.dmarc).toBe("unknown");
    expect(checkEmail(parsedPlain, plain)).toEqual([]);

    const oversized = `From: user@example.com\nX-Pad: ${"a".repeat(40_000)}`;
    const parsedOversized = parseEmailHeaders(oversized);
    expect(parsedOversized.truncated).toBe(true);
    expect(parsedOversized.from?.address).toBe("user@example.com");
  });
});
