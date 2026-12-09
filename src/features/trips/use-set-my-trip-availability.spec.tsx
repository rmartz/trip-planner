import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { TripAvailability } from "@/lib/types/trip-availability";
import {
  tripAvailabilityQueryOptions,
  useSetMyTripAvailability,
  useTripAvailability,
} from "./use-trip-availability";

const TRIP_ID = "trip-1";
const UID = "uid-me";
const QUERY_KEY = tripAvailabilityQueryOptions(TRIP_ID).queryKey;

interface PendingPut {
  body: { availableDates: string[] };
  resolve: (ok: boolean) => void;
}

let pendingPuts: PendingPut[];
let getCalls: number;
let queryClient: QueryClient;

function makeTripAvailability(
  overrides: Partial<TripAvailability> = {},
): TripAvailability {
  return { uid: UID, tripId: TRIP_ID, availableDates: [], ...overrides };
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

beforeEach(() => {
  pendingPuts = [];
  getCalls = 0;
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  vi.spyOn(globalThis, "fetch").mockImplementation((_url, init) => {
    if (init?.method === "PUT") {
      return new Promise<Response>((resolve) => {
        pendingPuts.push({
          body: JSON.parse(init.body as string) as PendingPut["body"],
          resolve: (ok) => {
            resolve({ ok, status: ok ? 200 : 500 } as Response);
          },
        });
      });
    }
    getCalls += 1;
    return Promise.resolve({
      ok: true,
      json: () => ({ availability: [] }),
    } as unknown as Response);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useSetMyTripAvailability", () => {
  it("updates the cached availability before the save resolves", async () => {
    queryClient.setQueryData(QUERY_KEY, [makeTripAvailability()]);
    const { result } = renderHook(
      () => useSetMyTripAvailability(TRIP_ID, UID),
      { wrapper },
    );

    act(() => {
      result.current.mutate(["2026-01-05"]);
    });

    await waitFor(() => {
      expect(queryClient.getQueryData(QUERY_KEY)).toEqual([
        makeTripAvailability({ availableDates: ["2026-01-05"] }),
      ]);
    });
  });

  it("restores the previous availability when the save fails", async () => {
    const before = [makeTripAvailability({ availableDates: ["2026-01-01"] })];
    queryClient.setQueryData(QUERY_KEY, before);
    const { result } = renderHook(
      () => useSetMyTripAvailability(TRIP_ID, UID),
      { wrapper },
    );

    act(() => {
      result.current.mutate(["2026-01-05"]);
    });
    await waitFor(() => {
      expect(pendingPuts).toHaveLength(1);
    });
    act(() => {
      pendingPuts[0]?.resolve(false);
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryClient.getQueryData(QUERY_KEY)).toEqual(before);
  });

  it("sends queued saves in order and refetches only after the last one", async () => {
    // A mounted query observer, as on the page, so invalidation refetches.
    const { result } = renderHook(
      () => {
        useTripAvailability(TRIP_ID);
        return useSetMyTripAvailability(TRIP_ID, UID);
      },
      { wrapper },
    );
    await waitFor(() => {
      expect(getCalls).toBe(1);
    });
    getCalls = 0;

    act(() => {
      result.current.mutate(["2026-01-01"]);
      result.current.mutate(["2026-01-01", "2026-01-02"]);
    });
    await waitFor(() => {
      expect(pendingPuts).toHaveLength(1);
    });
    act(() => {
      pendingPuts[0]?.resolve(true);
    });
    await waitFor(() => {
      expect(pendingPuts).toHaveLength(2);
    });
    expect(getCalls).toBe(0);

    act(() => {
      pendingPuts[1]?.resolve(true);
    });
    await waitFor(() => {
      expect(getCalls).toBe(1);
    });
    expect(pendingPuts.map((put) => put.body.availableDates)).toEqual([
      ["2026-01-01"],
      ["2026-01-01", "2026-01-02"],
    ]);
  });
});
