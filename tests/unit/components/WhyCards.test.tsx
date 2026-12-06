// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { enCopy } from "@/content/en";
import { WhyCards } from "@/components/analyzer/WhyCards";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

afterEach(() => {
  cleanup();
});

describe("WhyCards", () => {
  it("shows top 5 flags, groups extras into details, renders AI explanation, and shows NEG signs", () => {
    const sample = makeMockAnalyzeResponse();
    const sevenFindings = Array.from({ length: 7 }, (_, i) => ({
      ruleId: `RULE-${i + 1}`,
      family: "URG" as const,
      weight: i === 0 ? 22 : 12,
      label: `Flag label ${i + 1}`,
      why: `Plain reason ${i + 1}`,
      spans: i === 0 ? [{ start: 0, end: 6 }] : [],
    }));

    const negFinding = {
      ruleId: "URL-OFFICIAL-BRAND-DOMAIN",
      family: "NEG" as const,
      weight: -10,
      label: "Official domain match",
      why: "Domain matched official list.",
      spans: [],
    };

    render(
      <WhyCards
        copy={enCopy}
        positiveFindings={sevenFindings}
        negativeFindings={[negFinding]}
        modelEvidence={sample.evidence}
        whatWouldChangeThis={sample.analysis.whatWouldChangeThis}
        missingInfo={sample.analysis.missingInfo}
        modelSummary={sample.modelSummary}
        usedModel
        checkedText="Urgent message text here"
      />,
    );

    expect(screen.getByText(enCopy.why.aiHeading)).toBeInTheDocument();
    expect(screen.getByText("Flag label 1")).toBeInTheDocument();
    expect(screen.getByText("Flag label 5")).toBeInTheDocument();
    expect(screen.getByText("Show all (7)")).toBeInTheDocument();
    expect(screen.getByText(enCopy.why.calmingHeading)).toBeInTheDocument();
    expect(screen.getByText("Official domain match")).toBeInTheDocument();
  });

  it("shows calm note when modelSummary is null and rules had zero findings", () => {
    render(
      <WhyCards
        copy={enCopy}
        positiveFindings={[]}
        negativeFindings={[]}
        modelEvidence={[]}
        whatWouldChangeThis={[]}
        missingInfo={[]}
        modelSummary={null}
        usedModel={false}
        checkedText="Hello"
      />,
    );

    expect(screen.getByText(enCopy.why.aiUnavailableNote)).toBeInTheDocument();
    expect(screen.getByText(enCopy.why.noFindingsNote)).toBeInTheDocument();
  });
});
