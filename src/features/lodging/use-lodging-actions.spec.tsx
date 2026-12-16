import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { LodgingStatus } from "@/lib/types/lodging";
import { useLodgingActions } from "./use-lodging-actions";
import { lodgingInviteesQueryKey } from "./use-lodging-invitees";

const queryClient = new QueryClient();

vi.mock("@tanstack/react-query", async (importActual) => ({
  ...(await importActual<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => queryClient,
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useLodgingActions", () => {
  it("refreshes the member's invitees only once their own lodging has refreshed", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    const refreshed: unknown[] = [];
    let finishOwnLodging: (() => void) | undefined;
    vi.spyOn(queryClient, "invalidateQueries").mockImplementation((filters) => {
      refreshed.push(filters?.queryKey);
      return filters?.queryKey?.[0] === "lodging"
        ? new Promise<void>((resolve) => {
            finishOwnLodging = resolve;
          })
        : Promise.resolve();
    });
    const { result } = renderHook(() => useLodgingActions("trip-1"));
    const saving = result.current.saveOwnStatus("stop-1", {
      status: LodgingStatus.NeedLodging,
    });
    await waitFor(() => {
      expect(refreshed).toEqual([["lodging", "trip-1", "stop-1"]]);
    });
    finishOwnLodging?.();
    await saving;
    expect(refreshed).toContainEqual(
      lodgingInviteesQueryKey("trip-1", "stop-1"),
    );
  });
});
