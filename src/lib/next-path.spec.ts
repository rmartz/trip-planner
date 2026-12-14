import { describe, expect, it } from "vitest";
import { getNextPath } from "./next-path";

describe("getNextPath", () => {
  it("returns a same-origin path", () => {
    expect(getNextPath(new URLSearchParams({ next: "/trips/trip-1" }))).toBe(
      "/trips/trip-1",
    );
  });

  it("falls back to the home page when next is missing", () => {
    expect(getNextPath(new URLSearchParams())).toBe("/");
  });

  it.each([
    "//evil.test",
    "/\\evil.test",
    "/\t/evil.test",
    "/\n/evil.test",
    "/\r\\evil.test",
    "https://evil.test",
    "trips",
  ])("falls back to the home page for %j", (next) => {
    expect(getNextPath(new URLSearchParams({ next }))).toBe("/");
  });
});
