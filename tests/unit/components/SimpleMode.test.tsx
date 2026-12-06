// @vitest-environment jsdom

import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enCopy } from "@/content/en";
import { ActionPanel } from "@/components/analyzer/ActionPanel";
import { LinksChecked } from "@/components/analyzer/LinksChecked";
import { TacticMeter } from "@/components/analyzer/TacticMeter";
import { WhyCards } from "@/components/analyzer/WhyCards";
import { YourMessage } from "@/components/analyzer/YourMessage";
import { VerdictCard } from "@/components/analyzer/VerdictCard";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

afterEach(() => {
  cleanup();
});

describe("Simple Mode rendering behavior", () => {
  it("caps action steps at 3 with 'Do this first', collapses message & quotes, hides tactic meter and calming signs, and opens links only when listed", () => {
    const sample = makeMockAnalyzeResponse();
    const fiveFindings = Array.from({ length: 5 }, (_, i) => ({
      ruleId: `RULE-${i + 1}`,
      family: "URG" as const,
      weight: 20,
      label: `Simple rule ${i + 1}`,
      why: `Plain reason ${i + 1}`,
      spans: [{ start: 0, end: 5 }],
    }));

    const { rerender } = render(
      <div>
        <VerdictCard
          copy={enCopy}
          analysis={sample.analysis}
          headingRef={createRef()}
          mode="simple"
        />
        <ActionPanel
          copy={enCopy}
          level="critical"
          scamType="kyc_bank_block"
          selectedAction="paid_money"
          onSelectAction={vi.fn()}
          mode="simple"
        />
        <WhyCards
          copy={enCopy}
          mode="simple"
          positiveFindings={fiveFindings}
          negativeFindings={[
            {
              ruleId: "URL-OFFICIAL-BRAND-DOMAIN",
              family: "NEG",
              weight: -5,
              label: "Official brand",
              why: "Calming",
              spans: [],
            },
          ]}
          modelEvidence={[]}
          whatWouldChangeThis={[]}
          missingInfo={[]}
          modelSummary={sample.modelSummary}
          usedModel
          checkedText="Urgent message here"
        />
        <YourMessage
          copy={enCopy}
          checkedText="Urgent message here"
          positiveFindings={fiveFindings}
          mode="simple"
          onEditAgain={vi.fn()}
          onCheckAnother={vi.fn()}
        />
        <TacticMeter copy={enCopy} tacticMeter={sample.analysis.tacticMeter} mode="simple" />
        <LinksChecked
          copy={enCopy}
          linksChecked={[
            {
              display: "hxxps://bad[.]example",
              verdict: "listed",
              googleDerived: true,
            },
          ]}
          mode="simple"
        />
      </div>,
    );

    // First step shows "Do this first" and <= 3 action steps
    expect(screen.getByText(enCopy.actions.simpleFirstBadge)).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").length).toBeLessThanOrEqual(4); // <= 3 action steps + 1 link item

    // WhyCards shows only top 3 and collapses quotes
    expect(screen.getByText("Simple rule 1")).toBeInTheDocument();
    expect(screen.getByText("Simple rule 3")).toBeInTheDocument();
    expect(screen.queryByText("Simple rule 4")).not.toBeInTheDocument();
    expect(screen.queryByText(enCopy.why.calmingHeading)).not.toBeInTheDocument();
    expect(screen.getAllByText(enCopy.why.showQuotesLabel).length).toBeGreaterThan(0);

    // TacticMeter hidden completely
    expect(screen.queryByText(enCopy.tacticMeter.heading)).not.toBeInTheDocument();

    // YourMessage starts collapsed
    const msgSummary = screen.getByText(enCopy.yourMessage.simpleToggleSummary);
    expect(msgSummary.closest("details")).not.toHaveAttribute("open");

    // Listed link opens links details automatically
    const linksSummary = screen.getByText("Show links checked (1)");
    expect(linksSummary.closest("details")).toHaveAttribute("open");

    // Non-listed link keeps details collapsed in Simple Mode
    rerender(
      <LinksChecked
        copy={enCopy}
        linksChecked={[
          {
            display: "hxxps://sbi[.]bank[.]in",
            verdict: "not_listed",
            googleDerived: true,
          },
        ]}
        mode="simple"
      />,
    );
    expect(screen.getByText("Show links checked (1)").closest("details")).not.toHaveAttribute(
      "open",
    );
  });
});
