// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { PREFS_STORAGE_KEY, readPreferences, savePreferences } from "@/lib/preferences";

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("preferences storage", () => {
  it("persists only language and simple mode choices cleanly", () => {
    expect(readPreferences()).toEqual({ language: "en", mode: "standard" });

    savePreferences({ language: "hi", mode: "simple" });
    expect(readPreferences()).toEqual({ language: "hi", mode: "simple" });
    expect(window.localStorage.getItem(PREFS_STORAGE_KEY)).toBe(
      '{"language":"hi","mode":"simple"}',
    );
  });

  it("sanitizes invalid stored values and survives blocked localStorage access", () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, '{"language":"zz","mode":"broken"}');
    expect(readPreferences()).toEqual({ language: "en", mode: "standard" });

    window.localStorage.setItem(PREFS_STORAGE_KEY, "not-json");
    expect(readPreferences()).toEqual({ language: "en", mode: "standard" });

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });

    expect(() => savePreferences({ language: "mr", mode: "simple" })).not.toThrow();
    expect(readPreferences()).toEqual({ language: "en", mode: "standard" });
  });
});
