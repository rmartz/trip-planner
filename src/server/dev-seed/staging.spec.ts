import { describe, expect, it } from "vitest";
import { buildSeed } from "./index";
import {
  assertOwnedDocs,
  assertStagingProject,
  STAGING_OWNED_ROOTS,
} from "./staging";

describe("assertStagingProject", () => {
  it("accepts the staging project", () => {
    expect(() => {
      assertStagingProject("trip-planner-staging");
    }).not.toThrow();
  });

  it.each([
    undefined,
    "",
    "trip-planner-ae59d",
    "demo-trip-planner",
    "trip-planner-staging-2",
  ])("refuses %s", (projectId) => {
    expect(() => {
      assertStagingProject(projectId);
    }).toThrow("Refusing to seed");
  });
});

describe("STAGING_OWNED_ROOTS", () => {
  it("is exactly the sample trip and the test users", () => {
    expect(STAGING_OWNED_ROOTS).toEqual([
      "trips/seed-seattle-trip",
      "users/synthetic:alex",
      "users/synthetic:jordan",
      "users/synthetic:morgan",
      "users/synthetic:sam",
      "users/synthetic:taylor",
    ]);
  });
});

describe("assertOwnedDocs", () => {
  it("accepts every document of the sample seed", () => {
    expect(() => {
      assertOwnedDocs(buildSeed(new Date("2027-03-01T12:00:00Z")).docs);
    }).not.toThrow();
  });

  it.each(["trips/real-trip", "trips/seed-seattle-trip-2", "users/real-uid"])(
    "refuses %s",
    (path) => {
      expect(() => {
        assertOwnedDocs([{ path, data: {} }]);
      }).toThrow(path);
    },
  );
});
