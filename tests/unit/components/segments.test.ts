import { describe, expect, it } from "vitest";
import {
  buildSegments,
  getHighlightableFindings,
  type HighlightableFinding,
} from "@/components/analyzer/segments";

describe("evidence text segmentation", () => {
  it("returns empty array for empty text and a single unhighlighted segment when no findings match", () => {
    expect(buildSegments("", [])).toEqual([]);
    expect(buildSegments("Hello friend", [])).toEqual([
      {
        start: 0,
        end: 12,
        text: "Hello friend",
        highlighted: false,
        flagNumbers: [],
        maxWeight: 0,
      },
    ]);
  });

  it("ignores negative findings and clamps out-of-bounds spans without scrambling characters", () => {
    const text = "Urgent OTP check at https://sbi.bank.in now!";
    const findings: HighlightableFinding[] = [
      {
        family: "NEG",
        weight: -10,
        label: "Official domain",
        spans: [{ start: 20, end: 39 }],
      },
      {
        family: "URG",
        weight: 14,
        label: "Urgency",
        spans: [{ start: -5, end: 6 }],
      },
      {
        family: "CRED",
        weight: 22,
        label: "OTP request",
        spans: [{ start: 7, end: 100 }],
      },
    ];

    const positives = getHighlightableFindings(findings);
    expect(positives).toHaveLength(2);

    const segs = buildSegments(text, positives);
    expect(segs.map((s) => s.text).join("")).toBe(text);
    expect(segs[0]).toMatchObject({
      text: "Urgent",
      highlighted: true,
      flagNumbers: [1],
      maxWeight: 14,
    });
    expect(segs[1]).toMatchObject({ text: " ", highlighted: false, flagNumbers: [] });
    expect(segs[2]).toMatchObject({
      text: "OTP check at https://sbi.bank.in now!",
      highlighted: true,
      flagNumbers: [2],
      maxWeight: 22,
    });
  });

  it("splits overlapping spans and collects sorted unique flag numbers with max weight", () => {
    const text = "Share your OTP right now please";
    const findings: HighlightableFinding[] = [
      {
        family: "CRED",
        weight: 18,
        label: "OTP ask",
        spans: [{ start: 0, end: 14 }],
      },
      {
        family: "URG",
        weight: 12,
        label: "Time pressure",
        spans: [{ start: 11, end: 24 }],
      },
    ];

    const segs = buildSegments(text, findings);
    expect(segs.map((s) => s.text).join("")).toBe(text);
    expect(segs).toEqual([
      {
        start: 0,
        end: 11,
        text: "Share your ",
        highlighted: true,
        flagNumbers: [1],
        maxWeight: 18,
      },
      {
        start: 11,
        end: 14,
        text: "OTP",
        highlighted: true,
        flagNumbers: [1, 2],
        maxWeight: 18,
      },
      {
        start: 14,
        end: 24,
        text: " right now",
        highlighted: true,
        flagNumbers: [2],
        maxWeight: 12,
      },
      {
        start: 24,
        end: 31,
        text: " please",
        highlighted: false,
        flagNumbers: [],
        maxWeight: 0,
      },
    ]);
  });
});
