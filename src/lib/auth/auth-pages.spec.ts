import { describe, expect, it } from "vitest";
import { isAuthPage } from "./auth-pages";

describe("isAuthPage", () => {
  it.each([
    "/sign-in",
    "/sign-in?next=%2Ftrips",
    "/sign-up",
    "/forgot-password",
  ])("treats %s as an auth page", (pathname) => {
    expect(isAuthPage(pathname)).toBe(true);
  });

  it.each(["/", "/notifications", "/trips/trip-1/lodging"])(
    "does not treat %s as an auth page",
    (pathname) => {
      expect(isAuthPage(pathname)).toBe(false);
    },
  );
});
