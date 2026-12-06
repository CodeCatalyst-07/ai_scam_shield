// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { enCopy } from "@/content/en";
import { LinksChecked } from "@/components/analyzer/LinksChecked";

afterEach(() => {
  cleanup();
});

describe("LinksChecked", () => {
  it("renders defanged links as non-clickable code with Safe Browsing badges and Google attribution", () => {
    render(
      <LinksChecked
        copy={enCopy}
        linksChecked={[
          {
            display: "hxxps://bad-phish[.]example/login",
            verdict: "listed",
            threatTypes: ["SOCIAL_ENGINEERING"],
            googleDerived: true,
          },
          {
            display: "hxxps://sbi[.]bank[.]in",
            verdict: "not_listed",
            googleDerived: true,
          },
          {
            display: "hxxps://unknown[.]example",
            verdict: "unknown",
            googleDerived: false,
          },
        ]}
      />,
    );

    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByText("hxxps://bad-phish[.]example/login")).toBeInTheDocument();
    expect(screen.getByText(enCopy.linksChecked.listedBadge)).toBeInTheDocument();
    expect(screen.getByText(enCopy.linksChecked.notListedBadge)).toBeInTheDocument();
    expect(screen.getByText(enCopy.linksChecked.notListedCaveat)).toBeInTheDocument();
    expect(screen.getByText(enCopy.linksChecked.unknownBadge)).toBeInTheDocument();
    expect(screen.getByText(enCopy.linksChecked.googleAttribution)).toBeInTheDocument();
  });

  it("omits Google attribution when no googleDerived links exist", () => {
    render(<LinksChecked copy={enCopy} linksChecked={[]} />);
    expect(screen.getByText(enCopy.linksChecked.emptyNote)).toBeInTheDocument();
    expect(screen.queryByText(enCopy.linksChecked.googleAttribution)).not.toBeInTheDocument();
  });
});
