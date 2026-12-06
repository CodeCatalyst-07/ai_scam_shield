// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enCopy } from "@/content/en";
import { hiCopy } from "@/content/hi";
import { hiNotes } from "@/content/notes.hi";
import { Analyzer } from "@/components/analyzer/Analyzer";
import { ShareReport } from "@/components/analyzer/ShareReport";
import { WhyCards } from "@/components/analyzer/WhyCards";
import { useReadAloud } from "@/components/analyzer/useReadAloud";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

const originalFetch = globalThis.fetch;
const originalClipboard = navigator.clipboard;
const originalSynth = window.speechSynthesis;
const originalUtterance = window.SpeechSynthesisUtterance;

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard });
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: originalSynth });
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    configurable: true,
    value: originalUtterance,
  });
  vi.restoreAllMocks();
});

describe("component error, translation, share, and speech branch coverage", () => {
  it("renders all Analyzer HTTP error variants and clears cleanly on Check another message", async () => {
    const user = userEvent.setup();
    const cases: Array<{ response: () => Response; expected: string }> = [
      {
        response: () =>
          new Response(JSON.stringify({ error: { code: "bad", message: "bad" } }), { status: 400 }),
        expected: enCopy.errorState.messages.validation,
      },
      {
        response: () => new Response(null, { status: 413 }),
        expected: enCopy.errorState.messages.tooLong,
      },
      {
        response: () => new Response(null, { status: 429, headers: { "Retry-After": "12" } }),
        expected: enCopy.errorState.messages.rateLimit.replace("{seconds}", "12"),
      },
      {
        response: () => new Response(null, { status: 403 }),
        expected: enCopy.errorState.messages.forbidden,
      },
    ];

    for (const c of cases) {
      globalThis.fetch = vi
        .fn()
        .mockImplementation(async () => c.response()) as unknown as typeof fetch;
      render(<Analyzer maxInputChars={5000} mode="simple" />);
      await user.click(screen.getByRole("button", { name: "Bank KYC SMS" }));
      await user.click(screen.getByRole("button", { name: enCopy.form.submitButton }));
      expect(await screen.findByText(c.expected)).toBeInTheDocument();
      cleanup();
    }

    // Network error + checkAnother path after recovery
    const payload = makeMockAnalyzeResponse();
    globalThis.fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ) as unknown as typeof fetch;

    render(<Analyzer maxInputChars={5000} />);
    await user.click(screen.getByRole("button", { name: "Bank KYC SMS" }));
    await user.click(screen.getByRole("button", { name: enCopy.form.submitButton }));
    expect(await screen.findByText(enCopy.errorState.messages.network)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: enCopy.errorState.retryButton }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Almost certainly a scam" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: enCopy.yourMessage.checkAnotherButton }));
    expect(
      screen.getByRole("heading", { level: 1, name: enCopy.hero.heading }),
    ).toBeInTheDocument();
  });

  it("renders WhyCards translated block, show original English, translation error fallback, and formatted notes", () => {
    const sample = makeMockAnalyzeResponse();
    const { rerender } = render(
      <WhyCards
        copy={hiCopy}
        language="hi"
        localizedNotes={hiNotes}
        positiveFindings={sample.analysis.findings}
        negativeFindings={[]}
        modelEvidence={sample.evidence}
        whatWouldChangeThis={sample.analysis.whatWouldChangeThis}
        missingInfo={[
          { id: "MISSING_URLS_TRUNCATED", text: "Only the first 10 of 14 links were checked." },
          { id: "MODEL_MISSING_1", text: "Sender headers absent." },
        ]}
        modelSummary={sample.modelSummary}
        activeTranslated={{
          language: "hi",
          summary: "हिन्दी सारांश",
          evidenceWhys: ["हिन्दी कारण"],
        }}
        isTranslating
        translationError={false}
        usedModel
        checkedText="suspended within 2 hours"
      />,
    );

    expect(screen.getByText(hiCopy.why.translatingNotice)).toBeInTheDocument();
    expect(screen.getByText(hiCopy.why.machineTranslatedBadge)).toBeInTheDocument();
    expect(screen.getByText(hiCopy.why.showOriginalEnglishLabel)).toBeInTheDocument();
    expect(screen.getByText("कुल 14 में से केवल पहले 10 लिंक जांचे गए।")).toBeInTheDocument();
    expect(screen.getByText("Sender headers absent.")).toHaveAttribute("lang", "en");

    rerender(
      <WhyCards
        copy={hiCopy}
        language="hi"
        localizedNotes={hiNotes}
        positiveFindings={[]}
        negativeFindings={[]}
        modelEvidence={sample.evidence}
        whatWouldChangeThis={[]}
        missingInfo={[]}
        modelSummary={sample.modelSummary}
        activeTranslated={null}
        isTranslating={false}
        translationError
        usedModel
        checkedText="hi"
      />,
    );

    expect(screen.getByText(hiCopy.why.translationErrorNotice)).toBeInTheDocument();
  });

  it("handles ShareReport missing clipboard API, localized family share for low/unknown, and fallback select", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });

    const sample = makeMockAnalyzeResponse({
      analysis: {
        ...makeMockAnalyzeResponse().analysis,
        level: "low",
        scamType: "unknown",
      },
    });

    render(
      <ShareReport
        copy={hiCopy}
        analysis={sample.analysis}
        checkedText="Sample benign notice"
        selectedAction="nothing_yet"
        familyShareNotes={hiNotes.familyShare}
      />,
    );

    await user.click(screen.getByRole("button", { name: hiCopy.shareReport.copyFamilyButton }));
    const box = screen.getByLabelText(hiCopy.shareReport.fallbackLabel) as HTMLTextAreaElement;
    expect(box.value).toContain(hiNotes.familyShare.introLow);
    fireEvent.focus(box);
  });

  it("handles useReadAloud stop(), onend/onerror callbacks, and missing speechSynthesis", () => {
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });
    const unsupported = renderHook(() => useReadAloud({ language: "en", speechText: "Verdict" }));
    expect(unsupported.result.current.supported).toBe(false);
    act(() => {
      unsupported.result.current.toggle();
      unsupported.result.current.stop();
    });

    class FakeUtterance {
      text: string;
      lang = "";
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    let lastUtterance: FakeUtterance | null = null;
    const cancelSpy = vi.fn();
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: FakeUtterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ lang: "en", name: "En" } as SpeechSynthesisVoice],
        cancel: cancelSpy,
        speak: (u: FakeUtterance) => {
          lastUtterance = u;
        },
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });

    const hook = renderHook(() => useReadAloud({ language: "en", speechText: "Safe steps" }));
    expect(hook.result.current.supported).toBe(true);
    act(() => hook.result.current.toggle());
    expect(hook.result.current.speaking).toBe(true);

    // Clicking toggle again stops speech
    act(() => hook.result.current.toggle());
    expect(hook.result.current.speaking).toBe(false);

    // Start then fire onerror -> resets speaking
    act(() => hook.result.current.toggle());
    act(() => lastUtterance?.onerror?.());
    expect(hook.result.current.speaking).toBe(false);
  });
});
