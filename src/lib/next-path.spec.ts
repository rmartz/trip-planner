import { describe, expect, it } from "vitest";
import { getNextPath } from "./next-path";

describe("getNextPath", () => {
  it("returns a same-origin path", () => {
    const next = "/trips/trip-1?tab=members#guests";
    expect(getNextPath(new URLSearchParams({ next }))).toBe(next);
  });

  it("falls back to the home page when next is missing", () => {
    expect(getNextPath(new URLSearchParams())).toBe("/");
  });

  it.each([
    "//",
    "//evil.test",
    "/.//evil.test",
    "/x/..//evil.test",
    "/%2e//evil.test",
    "/./\\evil.test",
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
