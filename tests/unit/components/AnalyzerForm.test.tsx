// @vitest-environment jsdom

import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enCopy } from "@/content/en";
import { AnalyzerForm } from "@/components/analyzer/AnalyzerForm";

afterEach(() => {
  cleanup();
});

describe("AnalyzerForm", () => {
  it("renders accessible counter, error states, example chips, and clear action", async () => {
    const user = userEvent.setup();
    const onTextChange = vi.fn();
    const onKindChange = vi.fn();
    const onSenderHintChange = vi.fn();
    const onClear = vi.fn();
    const onSelectExample = vi.fn();
    const onSubmit = vi.fn();

    render(
      <AnalyzerForm
        copy={enCopy}
        text=""
        kindChoice="auto"
        senderHint=""
        maxInputChars={50}
        isLoading={false}
        validationError="empty"
        textareaRef={createRef()}
        onTextChange={onTextChange}
        onKindChange={onKindChange}
        onSenderHintChange={onSenderHintChange}
        onClear={onClear}
        onSelectExample={onSelectExample}
        onSubmit={onSubmit}
      />,
    );

    const textbox = screen.getByLabelText(enCopy.form.textLabel);
    expect(textbox).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(enCopy.form.emptyError);
    expect(screen.getByText("0 / 50 characters")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Bank KYC SMS" }));
    expect(onSelectExample).toHaveBeenCalledWith(enCopy.examples.items[0]);

    await user.click(screen.getByRole("button", { name: enCopy.form.submitButton }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("shows near-limit announcement and clear button when near capacity", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    const nearText = "a".repeat(46);

    render(
      <AnalyzerForm
        copy={enCopy}
        text={nearText}
        kindChoice="message"
        senderHint="SBI"
        maxInputChars={50}
        isLoading={false}
        validationError={null}
        textareaRef={createRef()}
        onTextChange={vi.fn()}
        onKindChange={vi.fn()}
        onSenderHintChange={vi.fn()}
        onClear={onClear}
        onSelectExample={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText(enCopy.form.nearLimitNote)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: enCopy.form.clearButton }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
