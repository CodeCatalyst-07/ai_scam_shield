// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enCopy } from "@/content/en";
import { useAnalyzer } from "@/components/analyzer/useAnalyzer";
import { makeMockAnalyzeResponse } from "../../fixtures/analyzeResponseFactory";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("useAnalyzer state machine", () => {
  it("validates empty and over-limit inputs without issuing requests", async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const { result } = renderHook(() => useAnalyzer({ maxInputChars: 20 }));

    let outcome = "";
    await act(async () => {
      outcome = await result.current.submit();
    });
    expect(outcome).toBe("validation");
    expect(result.current.validationError).toBe("empty");
    expect(fetchSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.setText("This string is definitely longer than 20 characters.");
    });
    await act(async () => {
      outcome = await result.current.submit();
    });
    expect(outcome).toBe("validation");
    expect(result.current.validationError).toBe("too_long");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("handles happy submit, example loading, error recovery retaining text, and clearAll", async () => {
    const mockPayload = makeMockAnalyzeResponse();
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    ) as unknown as typeof fetch;

    const { result } = renderHook(() => useAnalyzer({ maxInputChars: 5000 }));

    act(() => {
      result.current.loadExample(enCopy.examples.items[0]!);
    });
    expect(result.current.text).toBe(enCopy.examples.items[0]!.text);

    await act(async () => {
      await result.current.submit();
    });
    expect(result.current.status).toBe("success");
    expect(result.current.response?.analysis.level).toBe("critical");

    act(() => {
      result.current.editCurrent();
    });
    expect(result.current.status).toBe("idle");

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { "Retry-After": "18" } }),
      ) as unknown as typeof fetch;

    await act(async () => {
      await result.current.submit();
    });
    expect(result.current.status).toBe("error");
    expect(result.current.error).toEqual({ code: "rate_limit", retryAfterSeconds: 18 });
    expect(result.current.text).toBe(enCopy.examples.items[0]!.text);

    act(() => {
      result.current.startNew();
    });
    expect(result.current.status).toBe("idle");
    expect(result.current.text).toBe("");
    expect(result.current.response).toBeNull();
  });

  it("cancels an in-flight request cleanly and returns to idle", async () => {
    globalThis.fetch = vi.fn().mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    ) as unknown as typeof fetch;

    const { result } = renderHook(() => useAnalyzer({ maxInputChars: 5000 }));
    act(() => {
      result.current.setText("Check this urgent message");
    });

    let submitPromise: Promise<unknown>;
    act(() => {
      submitPromise = result.current.submit();
    });
    expect(result.current.status).toBe("loading");

    act(() => {
      result.current.cancel();
    });
    expect(result.current.status).toBe("idle");
    await act(async () => {
      await submitPromise;
    });
  });
});
