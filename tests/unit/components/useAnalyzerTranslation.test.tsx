// @vitest-environment jsdom

import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAnalyzer } from "@/components/analyzer/useAnalyzer";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("useAnalyzer runtime language switch & translation merge", () => {
  it("merges only `translated`, caches per language, requires no fetch for English, and keeps English on error", async () => {
    const enPayload = makeMockAnalyzeResponse();
    const hiPayload = makeMockAnalyzeResponse({
      translation: { language: "hi", translated: true },
      translated: {
        language: "hi",
        summary: "यह संदेश नकली बैंक लिंक का उपयोग करता है।",
        evidenceWhys: ["अल्प समयसीमा से घबराहट पैदा करता है।"],
      },
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(enPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(hiPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 500 }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const { result, rerender } = renderHook(
      ({ language }: { language: "en" | "hi" | "mr" }) =>
        useAnalyzer({ maxInputChars: 5000, language }),
      { initialProps: { language: "en" } },
    );

    act(() => {
      result.current.setText(
        "Your SBI account suspended within 2 hours at https://sbi-kyc.example",
      );
    });

    await act(async () => {
      await result.current.submit();
    });
    expect(result.current.status).toBe("success");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Switch to Hindi -> fetches translation once and merges only `translated`
    rerender({ language: "hi" });
    await waitFor(() => {
      expect(result.current.activeTranslated?.language).toBe("hi");
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.response?.modelSummary).toBe(enPayload.modelSummary);
    expect(result.current.response?.analysis.level).toBe("critical");

    // Switching back to English requires zero requests
    rerender({ language: "en" });
    expect(result.current.activeTranslated).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Switching back to Hindi uses cached translation (zero extra requests)
    rerender({ language: "hi" });
    expect(result.current.activeTranslated?.summary).toBe(hiPayload.translated?.summary);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Switching to Marathi with server 500 sets translationError while keeping English modelSummary
    rerender({ language: "mr" });
    await waitFor(() => {
      expect(result.current.translationError).toBe(true);
    });
    expect(result.current.response?.modelSummary).toBe(enPayload.modelSummary);
  });
});
