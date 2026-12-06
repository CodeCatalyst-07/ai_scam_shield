import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isLuhnValid } from "@/core/redact/luhn";
import { redact } from "@/core/redact/redact";

describe("Luhn check and PII redaction", () => {
  it("validates Luhn card numbers and rejects invalid sequences", () => {
    expect(isLuhnValid("4532 0151 1283 0366")).toBe(true);
    expect(isLuhnValid("4532 0151 1283 0367")).toBe(false);
    expect(isLuhnValid("12345")).toBe(false);
  });

  it("redacts phone, OTP, Aadhaar, PAN, Luhn card, account, email local part, and UPI local part while keeping URLs and brands", () => {
    const sample = [
      "SBI Alert: Visit https://sbi.co.in/help or call +91 98765 43210.",
      "Your OTP is 482913.",
      "Aadhaar 2345 6789 0123, PAN ABCDE1234F, Card 4532 0151 1283 0366, Acct 12345678901234.",
      "Email rahul.sharma@example.com or UPI payme99@okaxis.",
    ].join(" ");

    const result = redact(sample);

    expect(result.redactedText).toContain("https://sbi.co.in/help");
    expect(result.redactedText).toContain("SBI Alert:");
    expect(result.redactedText).toContain("[PHONE_1]");
    expect(result.redactedText).toContain("[OTP_1]");
    expect(result.redactedText).toContain("[AADHAAR_1]");
    expect(result.redactedText).toContain("[PAN_1]");
    expect(result.redactedText).toContain("[CARD_1]");
    expect(result.redactedText).toContain("[ACCOUNT_1]");
    expect(result.redactedText).toContain("[EMAIL_USER_1]@example.com");
    expect(result.redactedText).toContain("[UPI_USER_1]@okaxis");

    expect(result.redactedText).not.toContain("98765");
    expect(result.redactedText).not.toContain("482913");
    expect(result.redactedText).not.toContain("ABCDE1234F");
    expect(result.redactedText).not.toContain("0366");
    expect(result.redactedText).not.toContain("rahul.sharma");
    expect(result.redactedText).not.toContain("payme99");
  });

  it("property: preserves benign text with no sensitive patterns", () => {
    const safeWords = fc.array(
      fc.constantFrom(
        "hello",
        "world",
        "please",
        "check",
        "bank",
        "invoice",
        "tomorrow",
        "meeting",
      ),
      { minLength: 1, maxLength: 12 },
    );

    fc.assert(
      fc.property(safeWords, (words) => {
        const text = words.join(" ");
        const result = redact(text);
        expect(result.redactedText).toBe(text);
        expect(result.tokens).toEqual([]);
      }),
      { numRuns: 50 },
    );
  });

  it("property: no 10+ consecutive digits survive in redactedText and redaction is idempotent", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 250 }), (raw) => {
        const first = redact(raw);
        expect(first.redactedText).not.toMatch(/\d{10,}/);

        const second = redact(first.redactedText);
        expect(second.redactedText).toBe(first.redactedText);
      }),
      { numRuns: 100 },
    );
  });
});
