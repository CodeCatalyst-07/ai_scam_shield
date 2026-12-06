// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useReadAloud } from "@/components/analyzer/useReadAloud";

const originalSynth = window.speechSynthesis;
const originalUtterance = window.SpeechSynthesisUtterance;

afterEach(() => {
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: originalSynth,
  });
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    configurable: true,
    value: originalUtterance,
  });
  vi.restoreAllMocks();
});

describe("useReadAloud", () => {
  it("hides control when unsupported or when no voice matches active language, and reacts to voiceschanged", () => {
    const listeners = new Set<() => void>();
    let currentVoices: SpeechSynthesisVoice[] = [
      { lang: "en-IN", name: "English India" } as SpeechSynthesisVoice,
    ];

    class FakeUtterance {
      text: string;
      lang = "";
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    const cancelSpy = vi.fn();
    const speakSpy = vi.fn();
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: FakeUtterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => currentVoices,
        cancel: cancelSpy,
        speak: speakSpy,
        addEventListener: (_evt: string, fn: () => void) => listeners.add(fn),
        removeEventListener: (_evt: string, fn: () => void) => listeners.delete(fn),
      },
    });

    const { result, rerender, unmount } = renderHook(
      ({ language, speechText }: { language: "en" | "hi" | "mr"; speechText: string }) =>
        useReadAloud({ language, speechText }),
      { initialProps: { language: "hi", speechText: "Verdict 1" } },
    );

    // No Hindi voice initially -> hidden
    expect(result.current.supported).toBe(false);

    // Simulate async voiceschanged loading Hindi voice
    act(() => {
      currentVoices = [
        { lang: "en-IN", name: "English India" } as SpeechSynthesisVoice,
        { lang: "hi-IN", name: "Hindi India" } as SpeechSynthesisVoice,
      ];
      listeners.forEach((fn) => fn());
    });
    expect(result.current.supported).toBe(true);

    // Toggle start -> chooses hi-IN voice and speaks verdict text
    act(() => {
      result.current.toggle();
    });
    expect(result.current.speaking).toBe(true);
    expect(speakSpy).toHaveBeenCalledTimes(1);
    const spokenUtterance = speakSpy.mock.calls[0]?.[0] as FakeUtterance;
    expect(spokenUtterance.lang).toBe("hi-IN");
    expect(spokenUtterance.text).toBe("Verdict 1");

    // New result cancels active speech
    rerender({ language: "hi", speechText: "Verdict 2" });
    expect(cancelSpy).toHaveBeenCalled();

    // Unmount cancels speech cleanly
    unmount();
    expect(cancelSpy).toHaveBeenCalled();
  });
});
