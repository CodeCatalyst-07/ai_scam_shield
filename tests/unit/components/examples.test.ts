import { describe, expect, it } from "vitest";
import { enCopy } from "@/content/en";
import { analyzeDeterministic, fuse } from "@/core";

describe("example prompts against src/core engine", () => {
  it("classifies the 3 scam examples as likely/critical and the official bank notice as low", () => {
    const verdicts = new Map<string, string>();

    for (const example of enCopy.examples.items) {
      const det = analyzeDeterministic({
        kind: example.kind,
        text: example.text,
        ...(example.senderHint ? { senderHint: example.senderHint } : {}),
      });
      const final = fuse(det);
      verdicts.set(example.id, final.level);
    }

    expect(["likely", "critical"]).toContain(verdicts.get("kyc-sms"));
    expect(["likely", "critical"]).toContain(verdicts.get("upi-refund"));
    expect(["likely", "critical"]).toContain(verdicts.get("parcel-email"));
    expect(verdicts.get("legit-bank")).toBe("low");
  });
});
