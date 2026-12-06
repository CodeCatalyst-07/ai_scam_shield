// @vitest-environment jsdom

import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { enCopy } from "@/content/en";
import { VerdictCard } from "@/components/analyzer/VerdictCard";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

afterEach(() => {
  cleanup();
});

describe("VerdictCard", () => {
  it("renders critical alert badge, category badge, confidence, and degraded notices", () => {
    const mock = makeMockAnalyzeResponse();

    render(
      <VerdictCard
        copy={enCopy}
        analysis={mock.analysis}
        degraded={["model_unavailable", "reputation_unavailable"]}
        headingRef={createRef()}
      />,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Almost certainly a scam",
    );
    expect(screen.getByText(enCopy.verdict.criticalPill)).toBeInTheDocument();
    expect(screen.getByText(enCopy.verdict.degradedBannerTitle)).toBeInTheDocument();
    expect(
      screen.getByText(enCopy.verdict.degradedMessages.model_unavailable),
    ).toBeInTheDocument();
  });

  it("renders low, caution, and likely states without critical solid pill", () => {
    const low = makeMockAnalyzeResponse({
      analysis: {
        ...makeMockAnalyzeResponse().analysis,
        level: "low",
        label: "Low concern",
        scamType: "unknown",
        confidence: "medium",
      },
    });

    const { rerender } = render(
      <VerdictCard
        copy={enCopy}
        analysis={low.analysis}
        degraded={[]}
        headingRef={createRef()}
      />,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Low concern");
    expect(screen.queryByText(enCopy.verdict.criticalPill)).not.toBeInTheDocument();

    rerender(
      <VerdictCard
        copy={enCopy}
        analysis={{ ...low.analysis, level: "caution", label: "Be careful" }}
        degraded={[]}
        headingRef={createRef()}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Be careful");

    rerender(
      <VerdictCard
        copy={enCopy}
        analysis={{ ...low.analysis, level: "likely", label: "Likely a scam" }}
        degraded={[]}
        headingRef={createRef()}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Likely a scam");
  });
});
