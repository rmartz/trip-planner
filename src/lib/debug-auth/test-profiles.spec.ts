import { describe, expect, it } from "vitest";
import { TripRole } from "@/lib/types/trip";
import {
  hasSyntheticPrefix,
  isEligibleTestUid,
  TEST_CAST,
  TEST_PROFILES,
} from "./test-profiles";

describe("the test cast", () => {
  it("gives every test user a uid under the reserved prefix", () => {
    expect(
      TEST_PROFILES.filter(({ uid }) => !uid.startsWith("synthetic:")),
    ).toEqual([]);
  });

  it("has both planners and guests", () => {
    expect(new Set(TEST_PROFILES.map(({ role }) => role))).toEqual(
      new Set([TripRole.Guest, TripRole.Planner]),
    );
  });
});

describe("hasSyntheticPrefix", () => {
  it("returns false for a real 28-char Firebase uid", () => {
    expect(hasSyntheticPrefix("aRealFirebaseUid000000000001")).toBe(false);
  });

  it("returns true for a synthetic-prefixed uid", () => {
    expect(hasSyntheticPrefix("synthetic:anything")).toBe(true);
  });
});

describe("isEligibleTestUid", () => {
  it("returns true for a test user", () => {
    expect(isEligibleTestUid(TEST_CAST.alex.uid)).toBe(true);
  });

  it("returns false for a synthetic uid not in the cast", () => {
    expect(isEligibleTestUid("synthetic:intruder")).toBe(false);
  });

  it("returns false for a real uid", () => {
    expect(isEligibleTestUid("aRealFirebaseUid000000000001")).toBe(false);
  });
});
