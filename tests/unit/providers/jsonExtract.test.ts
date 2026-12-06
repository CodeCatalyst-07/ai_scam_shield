import { describe, expect, it } from "vitest";
import { extractFirstJsonObject } from "@/providers/jsonExtract";

describe("tolerant JSON object extractor", () => {
  it("extracts JSON wrapped in markdown fences and ignores trailing prose", () => {
    const raw =
      '```json\n{"scamType":"otp_theft","suggestedLevel":"likely"}\n```\nHere is the result.';
    expect(extractFirstJsonObject(raw)).toEqual({
      scamType: "otp_theft",
      suggestedLevel: "likely",
    });
  });

  it("handles braces inside quoted strings, escapes, and nested objects", () => {
    const raw =
      'Prefix text {"a": {"nested": "value with {braces} and \\"quotes\\""}, "b": [1, 2]} trailing';
    expect(extractFirstJsonObject(raw)).toEqual({
      a: { nested: 'value with {braces} and "quotes"' },
      b: [1, 2],
    });
  });

  it("returns null for empty, truncated, or invalid JSON objects", () => {
    expect(extractFirstJsonObject("")).toBeNull();
    expect(extractFirstJsonObject("   ")).toBeNull();
    expect(extractFirstJsonObject("no braces here")).toBeNull();
    expect(extractFirstJsonObject('{"a": 1, "b": ')).toBeNull();
    expect(extractFirstJsonObject("{not: valid json}")).toBeNull();
  });
});
