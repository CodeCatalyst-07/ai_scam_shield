// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enCopy } from "@/content/en";
import { Analyzer } from "@/components/analyzer/Analyzer";
import { TacticMeter } from "@/components/analyzer/TacticMeter";
import { YourMessage } from "@/components/analyzer/YourMessage";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

const originalFetch = globalThis.fetch;

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("YourMessage, TacticMeter, Header, Footer, and Analyzer integration", () => {
  it("renders inline highlighted marks with hidden flag prefixes and anchor links", async () => {
    const user = userEvent.setup();
    const onEditAgain = vi.fn();
    const onCheckAnother = vi.fn();
    const sample = makeMockAnalyzeResponse();

    render(
      <YourMessage
        copy={enCopy}
        checkedText="Dear customer, your SBI YONO account will be suspended within 2 hours due to PAN KYC at https://sbi-kyc-update.example/verify now."
        positiveFindings={sample.analysis.findings}
        onEditAgain={onEditAgain}
        onCheckAnother={onCheckAnother}
      />,
    );

    expect(screen.getByText(/Warning 1:/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "[1]" })).toHaveAttribute("href", "#flag-1");
    await user.click(screen.getByRole("button", { name: enCopy.yourMessage.editAgainButton }));
    expect(onEditAgain).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: enCopy.yourMessage.checkAnotherButton }));
    expect(onCheckAnother).toHaveBeenCalledTimes(1);
  });

  it("renders all 6 tactic meter rows and layout chrome", () => {
    const sample = makeMockAnalyzeResponse();
    render(
      <>
        <Header copy={enCopy} />
        <TacticMeter copy={enCopy} tacticMeter={sample.analysis.tacticMeter} />
        <Footer copy={enCopy} />
      </>,
    );

    expect(screen.getByText(enCopy.tacticMeter.labels.urgency)).toBeInTheDocument();
    expect(screen.getByText(enCopy.tacticMeter.labels.payment)).toBeInTheDocument();
    expect(screen.getByText(enCopy.footer.guidanceLine)).toBeInTheDocument();
  });

  it("runs Analyzer through form -> error retry -> results -> back to edit cleanly", async () => {
    const user = userEvent.setup();
    const mockPayload = makeMockAnalyzeResponse();

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(mockPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ) as unknown as typeof fetch;

    render(<Analyzer maxInputChars={5000} />);

    await user.click(screen.getByRole("button", { name: "Bank KYC SMS" }));
    await user.click(screen.getByRole("button", { name: enCopy.form.submitButton }));

    expect(
      await screen.findByRole("heading", { level: 1, name: enCopy.errorState.heading }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: enCopy.errorState.retryButton }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Almost certainly a scam" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: enCopy.yourMessage.editAgainButton }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(enCopy.hero.heading);
  });
});
