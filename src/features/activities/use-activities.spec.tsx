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

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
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
});
