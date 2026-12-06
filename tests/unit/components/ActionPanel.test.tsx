// @vitest-environment jsdom

import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { enCopy } from "@/content/en";
import type { UserAction } from "@/core/types";
import { ActionPanel } from "@/components/analyzer/ActionPanel";

afterEach(() => {
  cleanup();
});

function ActionPanelHarness() {
  const [selected, setSelected] = useState<UserAction>("nothing_yet");
  return (
    <ActionPanel
      copy={enCopy}
      level="critical"
      scamType="kyc_bank_block"
      selectedAction={selected}
      onSelectAction={setSelected}
    />
  );
}

describe("ActionPanel", () => {
  it("switches steps cleanly when user changes situation chip and links to India helpline 1930", async () => {
    const user = userEvent.setup();
    render(<ActionPanelHarness />);

    expect(screen.getByRole("button", { name: "Nothing yet" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    expect(screen.getByText(enCopy.actions.startHereBadge)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sent money" }));
    expect(screen.getByRole("button", { name: "Sent money" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("link", { name: /Call 1930/i })).toHaveAttribute("href", "tel:1930");
    expect(screen.getByText(/You are not alone/i)).toBeInTheDocument();
  });
});
