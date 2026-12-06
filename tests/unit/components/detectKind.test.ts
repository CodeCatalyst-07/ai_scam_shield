import { describe, expect, it } from "vitest";
import { detectKind } from "@/components/analyzer/detectKind";

describe("detectKind", () => {
  it("defaults empty or casual SMS text to message", () => {
    expect(detectKind("")).toBe("message");
    expect(detectKind("   ")).toBe("message");
    expect(
      detectKind("Your account will be closed today unless you share the OTP right now."),
    ).toBe("message");
  });

  it("detects explicit URLs, UPI URIs, and standalone domain paths as url", () => {
    expect(detectKind("https://sbi-kyc.example/verify")).toBe("url");
    expect(detectKind("<http://login-verify.example>")).toBe("url");
    expect(detectKind("upi://pay?pa=scam@okaxis&am=500")).toBe("url");
    expect(detectKind("sbi-kyc-update.example/login")).toBe("url");
  });

  it("detects raw email headers as email", () => {
    expect(
      detectKind(
        "From: Support <help@example.test>\nSubject: Urgent review\n\nPlease verify your details.",
      ),
    ).toBe("email");
    expect(
      detectKind(
        "Authentication-Results: spf=fail dmarc=fail\nSubject: Hold\n\nParcel detained.",
      ),
    ).toBe("email");
  });
});
