import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import {
  tripAvailabilityQueryOptions,
  withMyAvailableDates,
} from "./use-trip-availability";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("tripAvailabilityQueryOptions", () => {
  it("returns the availability array from the response", async () => {
    const availability = [
      { uid: "uid-a", tripId: "trip-1", availableDates: ["2026-01-01"] },
    ];
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: () => ({ availability }),
    } as unknown as Response);

    const result = await new QueryClient().query(
      tripAvailabilityQueryOptions("trip-1"),
    );

    expect(result).toEqual(availability);
  });

  it("throws when the availability request is not ok", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 403,
    } as unknown as Response);

    await expect(
      new QueryClient({
        defaultOptions: { queries: { retry: false } },
      }).query(tripAvailabilityQueryOptions("trip-1")),
    ).rejects.toThrow("Failed to fetch trip availability (403)");
  });
});

describe("withMyAvailableDates", () => {
  it("replaces the member's entry and keeps everyone else's", () => {
    const other = {
      uid: "uid-b",
      tripId: "trip-1",
      availableDates: ["2026-01-02"],
    };
    const result = withMyAvailableDates(
      [
        { uid: "uid-a", tripId: "trip-1", availableDates: ["2026-01-01"] },
        other,
      ],
      "uid-a",
      "trip-1",
      ["2026-01-03"],
    );
    expect(result).toEqual([
      other,
      { uid: "uid-a", tripId: "trip-1", availableDates: ["2026-01-03"] },
    ]);
  });

  it("adds an entry for a member who had not responded", () => {
    expect(withMyAvailableDates([], "uid-a", "trip-1", ["2026-01-01"])).toEqual(
      [{ uid: "uid-a", tripId: "trip-1", availableDates: ["2026-01-01"] }],
    );
  });
});
