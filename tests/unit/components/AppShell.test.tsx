// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/AppShell";
import { PREFS_STORAGE_KEY } from "@/lib/preferences";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.lang = "en";
  delete document.documentElement.dataset.simpleMode;
  vi.restoreAllMocks();
});

describe("AppShell language & Simple Mode integration", () => {
  it("switches language dynamically, toggles Simple Mode, updates <html> attributes, and persists prefs", async () => {
    const user = userEvent.setup();
    render(<AppShell maxInputChars={5000} />);

    const langSelect = screen.getByRole("combobox", { name: "Language" });
    await user.selectOptions(langSelect, "hi");

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("hi");
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("संदिग्ध संदेश");
    });

    const simpleButton = screen.getByRole("button", { name: "सरल दृश्य" });
    await user.click(simpleButton);

    expect(simpleButton).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.dataset.simpleMode).toBe("true");

    const stored = JSON.parse(window.localStorage.getItem(PREFS_STORAGE_KEY) ?? "{}") as {
      language?: string;
      mode?: string;
    };
    expect(stored).toEqual({ language: "hi", mode: "simple" });

    // Switch to Marathi
    await user.selectOptions(screen.getByRole("combobox", { name: "भाषा" }), "mr");
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("mr");
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("संशयास्पद संदेश");
    });
  });

  it("restores saved preferences on mount", async () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, '{"language":"mr","mode":"simple"}');
    render(<AppShell maxInputChars={5000} />);

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("mr");
      expect(document.documentElement.dataset.simpleMode).toBe("true");
    });
  });
});
