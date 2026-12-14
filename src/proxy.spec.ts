import { describe, expect, it } from "vitest";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "./proxy";

function doesProxyRun(path: string) {
  return unstable_doesMiddlewareMatch({
    config,
    url: `http://localhost${path}`,
  });
}

describe("proxy matcher", () => {
  // Anything the proxy runs on redirects a signed-out caller to /sign-in, so the
  // routes that sign a user in have to bypass it.
  it.each(["/api/auth/session", "/api/debug/impersonate"])(
    "lets a signed-out caller reach %s",
    (path) => {
      expect(doesProxyRun(path)).toBe(false);
    },
  );

  it.each([
    "/",
    "/trips/trip-1",
    "/api/trips",
    "/api/debug/impersonate-other",
    "/api/debug/impersonate/nested",
  ])("guards %s", (path) => {
    expect(doesProxyRun(path)).toBe(true);
  });
});
