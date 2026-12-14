import { describe, expect, it } from "vitest";
import type { TripAvailability } from "@/lib/types/trip-availability";
import {
  countAvailableByDate,
  dateKeyRange,
  memberAvailability,
  paintAvailableDates,
} from "./availability";

function makeTripAvailability(
  overrides: Partial<TripAvailability> = {},
): TripAvailability {
  return {
    uid: "uid-a",
    tripId: "trip-1",
    availableDates: [],
    ...overrides,
  };
}

describe("paintAvailableDates", () => {
  it("marks every dragged date when the first date is unmarked", () => {
    const result = paintAvailableDates(new Set(["2026-01-03"]), [
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
    ]);
    expect(result).toEqual(["2026-01-01", "2026-01-02", "2026-01-03"]);
  });

  it("clears every dragged date when the first date is marked", () => {
    const result = paintAvailableDates(
      new Set(["2026-01-01", "2026-01-02", "2026-01-05"]),
      ["2026-01-01", "2026-01-02", "2026-01-03"],
    );
    expect(result).toEqual(["2026-01-05"]);
  });

  it("toggles a single tapped date off", () => {
    expect(
      paintAvailableDates(new Set(["2026-01-01"]), ["2026-01-01"]),
    ).toEqual([]);
  });

  it("returns the current dates sorted when no keys are given", () => {
    expect(
      paintAvailableDates(new Set(["2026-01-02", "2026-01-01"]), []),
    ).toEqual(["2026-01-01", "2026-01-02"]);
  });
});

describe("dateKeyRange", () => {
  const KEYS = ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"];

  it("returns the dates from start to end inclusive", () => {
    expect(dateKeyRange(KEYS, "2026-01-02", "2026-01-04")).toEqual([
      "2026-01-02",
      "2026-01-03",
      "2026-01-04",
    ]);
  });

  it("keeps the start date first when the range runs backwards", () => {
    expect(dateKeyRange(KEYS, "2026-01-03", "2026-01-01")).toEqual([
      "2026-01-03",
      "2026-01-02",
      "2026-01-01",
    ]);
  });

  it("returns nothing when a date is not in the list", () => {
    expect(dateKeyRange(KEYS, "2026-01-03", "2026-02-01")).toEqual([]);
  });
});

describe("memberAvailability", () => {
  it("drops entries for uids that are no longer trip members", () => {
    const kept = makeTripAvailability({ uid: "uid-a" });
    const result = memberAvailability(
      [kept, makeTripAvailability({ uid: "uid-gone" })],
      ["uid-a", "uid-b"],
    );
    expect(result).toEqual([kept]);
  });
});

describe("countAvailableByDate", () => {
  it("counts members available on each date", () => {
    const result = countAvailableByDate(
      [
        makeTripAvailability({
          uid: "uid-a",
          availableDates: ["2026-01-01", "2026-01-02"],
        }),
        makeTripAvailability({ uid: "uid-b", availableDates: ["2026-01-02"] }),
      ],
      ["2026-01-01", "2026-01-02", "2026-01-03"],
    );
    expect(result).toEqual({
      "2026-01-01": 1,
      "2026-01-02": 2,
      "2026-01-03": 0,
    });
  });

  it("ignores dates outside the requested range", () => {
    const result = countAvailableByDate(
      [makeTripAvailability({ availableDates: ["2025-12-31"] })],
      ["2026-01-01"],
    );
    expect(result).toEqual({ "2026-01-01": 0 });
  });

  it("counts a duplicated date once per member", () => {
    const result = countAvailableByDate(
      [makeTripAvailability({ availableDates: ["2026-01-01", "2026-01-01"] })],
      ["2026-01-01"],
    );
    expect(result).toEqual({ "2026-01-01": 1 });
  });
});
