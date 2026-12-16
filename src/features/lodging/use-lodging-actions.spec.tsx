import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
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
  it("marks the invitees stale without refetching them after a save", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    const invalidate = vi
      .spyOn(queryClient, "invalidateQueries")
      .mockResolvedValue();
    const { result } = renderHook(() => useLodgingActions("trip-1"));
    await result.current.saveOwnStatus("stop-1", {
      status: LodgingStatus.NeedLodging,
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: lodgingInviteesQueryKey("trip-1", "stop-1"),
      refetchType: "none",
    });
  });
});
