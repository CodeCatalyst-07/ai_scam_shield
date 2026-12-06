// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enCopy } from "@/content/en";
import { ShareReport } from "@/components/analyzer/ShareReport";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

const originalClipboard = navigator.clipboard;

afterEach(() => {
  cleanup();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: originalClipboard,
  });
  vi.restoreAllMocks();
});

describe("ShareReport", () => {
  it("masks OTPs and phone numbers in copied report summary and excludes user text from family message", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    const sample = makeMockAnalyzeResponse();
    const sensitiveText =
      "Your OTP is 482913. Call 9876543210 or visit https://sbi-kyc.example/verify";

    render(
      <ShareReport
        copy={enCopy}
        analysis={sample.analysis}
        checkedText={sensitiveText}
        selectedAction="shared_otp"
      />,
    );

    await user.click(screen.getByRole("button", { name: enCopy.shareReport.copySummaryButton }));
    expect(writeText).toHaveBeenCalledTimes(1);
    const copiedSummary = String(writeText.mock.calls[0]?.[0] ?? "");
    expect(copiedSummary).not.toContain("482913");
    expect(copiedSummary).not.toContain("9876543210");
    expect(copiedSummary).toContain("hxxps://sbi-kyc[.]example/verify");
    expect(screen.getByText(enCopy.shareReport.copiedSummaryConfirmation)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: enCopy.shareReport.copyFamilyButton }));
    expect(writeText).toHaveBeenCalledTimes(2);
    const copiedFamily = String(writeText.mock.calls[1]?.[0] ?? "");
    expect(copiedFamily).not.toContain("482913");
    expect(copiedFamily).not.toContain("sbi-kyc.example");
    expect(screen.getByText(enCopy.shareReport.copiedFamilyConfirmation)).toBeInTheDocument();
  });

  it("reveals read-only fallback textarea when clipboard API rejects or is unavailable", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("blocked")) },
    });

    const sample = makeMockAnalyzeResponse();
    render(
      <ShareReport
        copy={enCopy}
        analysis={sample.analysis}
        checkedText="Call 9876543210"
        selectedAction="nothing_yet"
      />,
    );

    await user.click(screen.getByRole("button", { name: enCopy.shareReport.copySummaryButton }));
    const box = screen.getByLabelText(enCopy.shareReport.fallbackLabel);
    expect(box).toHaveAttribute("readonly");
    expect((box as HTMLTextAreaElement).value).not.toContain("9876543210");

    await user.click(screen.getByRole("button", { name: enCopy.shareReport.hideFallbackButton }));
    expect(screen.queryByLabelText(enCopy.shareReport.fallbackLabel)).not.toBeInTheDocument();
  });
});
