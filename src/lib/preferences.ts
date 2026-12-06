import type { UiLanguage, ViewMode } from "@/content/types";

export interface UiPreferences {
  readonly language: UiLanguage;
  readonly mode: ViewMode;
}

export const PREFS_STORAGE_KEY = "ai_scam_shield_prefs_v1";

const DEFAULT_PREFS: UiPreferences = {
  language: "en",
  mode: "standard",
};

function isValidLanguage(value: unknown): value is UiLanguage {
  return value === "en" || value === "hi" || value === "mr";
}

function isValidMode(value: unknown): value is ViewMode {
  return value === "standard" || value === "simple";
}

export function readPreferences(): UiPreferences {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return DEFAULT_PREFS;
    }
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;

    const parsed = JSON.parse(raw) as { language?: unknown; mode?: unknown };
    return {
      language: isValidLanguage(parsed?.language) ? parsed.language : "en",
      mode: isValidMode(parsed?.mode) ? parsed.mode : "standard",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: UiPreferences): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ language: prefs.language, mode: prefs.mode }),
    );
  } catch {
    // Storage may be disabled or full; silently fall back to memory-only state.
  }
}
