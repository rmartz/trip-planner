import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useProposeActivity, useUpdateActivity } from "./use-activities";

const INPUT = { name: "Ferry ride", estimatedDurationMinutes: 45 };

function makeWrapper() {
  const queryClient = new QueryClient();
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

/** Never answers; rejects when the request's signal aborts, as fetch does. */
function hangingFetch(_url: string, init: RequestInit) {
  return new Promise<Response>((_resolve, reject) => {
    init.signal?.addEventListener("abort", () => {
      reject(new Error("aborted"));
    });
  });
}

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("saving an activity", () => {
  it("fails a proposal at once when offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    onlineManager.setOnline(false);
    const { result } = renderHook(() => useProposeActivity("trip-1"), {
      wrapper: makeWrapper(),
    });
    act(() => {
      result.current.mutate({ input: INPUT, stopId: "stop-1" });
    });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });

  it("fails an edit at once when offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    onlineManager.setOnline(false);
    const { result } = renderHook(() => useUpdateActivity("trip-1"), {
      wrapper: makeWrapper(),
    });
    act(() => {
      result.current.mutate({
        activityId: "act-1",
        input: INPUT,
        stopId: "stop-1",
      });
    });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });

  it("fails a hung save when its timeout fires", async () => {
    const timeout = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(timeout.signal);
    const fetchSpy = vi.fn(hangingFetch);
    vi.stubGlobal("fetch", fetchSpy);
    const { result } = renderHook(() => useProposeActivity("trip-1"), {
      wrapper: makeWrapper(),
    });
    act(() => {
      result.current.mutate({ input: INPUT, stopId: "stop-1" });
    });
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });
    timeout.abort();
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });

  it("finishes a saved proposal even if the refetch hangs", async () => {
    vi.useFakeTimers();
    vi.spyOn(QueryClient.prototype, "invalidateQueries").mockReturnValue(
      new Promise(() => undefined),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response('{"activityId":"act-9"}')),
    );
    const { result } = renderHook(() => useProposeActivity("trip-1"), {
      wrapper: makeWrapper(),
    });
    act(() => {
      result.current.mutate({ input: INPUT, stopId: "stop-1" });
    });
    await act(() => vi.advanceTimersByTimeAsync(6_000));
    vi.useRealTimers();
    expect(result.current.isSuccess).toBe(true);
  });
});
