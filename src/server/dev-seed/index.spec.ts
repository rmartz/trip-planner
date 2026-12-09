import { describe, expect, it } from "vitest";
import { toDateKey } from "@/lib/dates";
import { firebaseToTransportationEntry } from "@/lib/firebase/schema/transportation";
import { computeTransportSummary } from "@/lib/trips/transport";
import { validateStay } from "@/lib/trips/stay";
import type { MemberStay } from "@/lib/trips/stay";
import { TRANSPORT_DIRECTIONS } from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { buildSeed, SEED_STOP_ID, SEED_TRIP_ID, SEED_USERS } from "./index";

const NOW = new Date("2027-03-01T12:00:00Z");
const tripPath = `trips/${SEED_TRIP_ID}`;

function docsUnder(collection: string) {
  return buildSeed(NOW).docs.filter(
    ({ path }) =>
      path.startsWith(`${tripPath}/${collection}/`) &&
      path.split("/").length === 4,
  );
}

function findUndefinedPaths(value: unknown, path: string): string[] {
  if (value === undefined) return [path];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      findUndefinedPaths(item, `${path}[${String(index)}]`),
    );
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, child]) =>
      findUndefinedPaths(child, `${path}.${key}`),
    );
  }
  return [];
}

describe("buildSeed", () => {
  it("writes no undefined values (Firestore rejects them)", () => {
    const { docs } = buildSeed(NOW);
    expect(
      docs.flatMap(({ path, data }) => findUndefinedPaths(data, path)),
    ).toEqual([]);
  });

  it("keeps memberUids identical on the trip, members and stops", () => {
    const { docs } = buildSeed(NOW);
    const tripMemberUids = docs.find(({ path }) => path === tripPath)?.data[
      "memberUids"
    ] as string[];
    const scoped = ["members", "stops"].flatMap(docsUnder);
    expect(scoped.map(({ data }) => data["memberUids"] as string[])).toEqual(
      scoped.map(() => tripMemberUids),
    );
  });

  it("sets memberUids to exactly the account members", () => {
    const { docs } = buildSeed(NOW);
    const tripMemberUids = docs.find(({ path }) => path === tripPath)?.data[
      "memberUids"
    ] as string[];
    const memberIds = docsUnder("members").map(({ path }) =>
      path.split("/").at(-1),
    );
    expect([...tripMemberUids].sort()).toEqual([...memberIds].sort());
  });

  it("seeds at least two planners", () => {
    const planners = docsUnder("members").filter(
      ({ data }) => data["role"] === TripRole.Planner,
    );
    expect(planners.length).toBeGreaterThanOrEqual(2);
  });

  it("seeds a single-destination trip with exactly one stop", () => {
    expect(docsUnder("stops").map(({ path }) => path)).toEqual([
      `${tripPath}/stops/${SEED_STOP_ID}`,
    ]);
  });

  it("seeds no legs", () => {
    expect(docsUnder("legs")).toEqual([]);
  });

  it("seeds transport for both directions", () => {
    const directions = new Set(
      docsUnder("transportation").map(
        ({ data }) => data["direction"] as unknown,
      ),
    );
    expect([...directions].sort()).toEqual(["home", "there"]);
  });

  it("stores the transport gap the seeded entries produce", () => {
    const { docs } = buildSeed(NOW);
    const entries = docsUnder("transportation")
      .map(({ path, data }) =>
        firebaseToTransportationEntry(path.split("/").at(-1) ?? "", data),
      )
      .filter((entry) => entry !== undefined);
    const memberIds = [
      ...docsUnder("members"),
      ...docsUnder("nonAccountMembers"),
    ].map(({ path }) => path.split("/").at(-1) ?? "");
    const expected = TRANSPORT_DIRECTIONS.reduce(
      (total, direction) =>
        total + computeTransportSummary(direction, memberIds, entries).gapCount,
      0,
    );
    const trip = docs.find(({ path }) => path === tripPath);
    expect(trip?.data["transportGapCount"]).toBe(expected);
  });

  it("starts the trip after the seed date so it stays upcoming", () => {
    const trip = buildSeed(NOW).docs.find(({ path }) => path === tripPath);
    const startDate = (
      trip?.data["startDate"] as { toDate: () => Date }
    ).toDate();
    expect(startDate.getTime()).toBeGreaterThan(NOW.getTime());
  });

  it("starts the trip at local midnight, like trips the app creates", () => {
    const trip = buildSeed(NOW).docs.find(({ path }) => path === tripPath);
    const startDate = (
      trip?.data["startDate"] as { toDate: () => Date }
    ).toDate();
    expect([
      startDate.getHours(),
      startDate.getMinutes(),
      startDate.getSeconds(),
    ]).toEqual([0, 0, 0]);
  });

  it("seeds partial stays that fall within the trip", () => {
    const trip = buildSeed(NOW).docs.find(({ path }) => path === tripPath);
    const toKey = (field: string) =>
      toDateKey((trip?.data[field] as { toDate: () => Date }).toDate());
    const range = { startDate: toKey("startDate"), endDate: toKey("endDate") };
    const stays = [
      ...docsUnder("members"),
      ...docsUnder("nonAccountMembers"),
    ].flatMap(({ data }) =>
      data["arrivalDate"] !== undefined || data["departureDate"] !== undefined
        ? [data as MemberStay]
        : [],
    );
    expect({
      count: stays.length,
      errors: stays.map((stay) => validateStay(stay, range)),
    }).toEqual({ count: 3, errors: [undefined, undefined, undefined] });
  });

  it("counts unread notifications per user for the Realtime Database", () => {
    expect(buildSeed(NOW).unreadCounts).toEqual({ [SEED_USERS.jordan.uid]: 2 });
  });

  it("writes a unique path for every document", () => {
    const paths = buildSeed(NOW).docs.map(({ path }) => path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
