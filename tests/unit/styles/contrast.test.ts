import { describe, expect, it } from "vitest";
import { UI_CONTRAST_PAIRS, contrastRatio } from "@/styles/contrast";

describe("UI token WCAG AA contrast", () => {
  it("satisfies minimum contrast ratios for all text, badge, and interactive control pairs", () => {
    for (const pair of UI_CONTRAST_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(ratio, `${pair.name} (${pair.fg} on ${pair.bg})`).toBeGreaterThanOrEqual(
        pair.minRatio,
      );
    }
  });
});
