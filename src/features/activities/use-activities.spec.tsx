import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { TimeOfDaySlot } from "@/lib/types/activity";
import {
  useProposeActivity,
  useSetActivityPin,
  useUpdateActivity,
} from "./use-activities";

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

describe("useSetActivityPin", () => {
  it("sends the pin to the activity's pin route", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useSetActivityPin("trip-1"), {
      wrapper: makeWrapper(),
    });
    act(() => {
      result.current.mutate({
        activityId: "act-4",
        pin: { pinned: true, slot: TimeOfDaySlot.Evening },
        stopId: "stop-2",
      });
    });
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/trips/trip-1/stops/stop-2/activities/act-4/pin",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ pinned: true, slot: "evening" }),
      }),
    );
  });

  it("reports a refused pin as an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 403 })),
    );
    const { result } = renderHook(() => useSetActivityPin("trip-1"), {
      wrapper: makeWrapper(),
    });
    act(() => {
      result.current.mutate({
        activityId: "act-4",
        pin: { pinned: false },
        stopId: "stop-2",
      });
    });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});
