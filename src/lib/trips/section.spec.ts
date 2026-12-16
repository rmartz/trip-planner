import { describe, expect, it } from "vitest";
import { tripSection } from "./section";

describe("tripSection", () => {
  it("is empty on the trip's main page", () => {
    expect(tripSection("/trips/t1")).toBe("");
  });

  it("is empty on the trip's main page with a trailing slash", () => {
    expect(tripSection("/trips/t1/")).toBe("");
  });

  it("is the section on a section page", () => {
    expect(tripSection("/trips/t1/lodging")).toBe("/lodging");
  });

  it("keeps only the section on a nested page", () => {
    expect(tripSection("/trips/t1/expenses/new")).toBe("/expenses");
  });

  it("drops a stop-specific route below the section", () => {
    expect(tripSection("/trips/t1/schedule/stop-9/build")).toBe("/schedule");
  });
});
