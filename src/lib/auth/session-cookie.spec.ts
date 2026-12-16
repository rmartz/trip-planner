import { afterEach, describe, expect, it, vi } from "vitest";

const verifySessionCookie = vi.fn();

vi.mock("@/lib/firebase/admin", () => ({
  getAdminAuth: () => ({ verifySessionCookie }),
}));

import { verifySessionUid } from "./session-cookie";

afterEach(() => {
  vi.clearAllMocks();
});

describe("verifySessionUid", () => {
  it("returns the uid of a valid session cookie", async () => {
    verifySessionCookie.mockResolvedValue({ uid: "synthetic:morgan" });
    expect(await verifySessionUid("cookie-value")).toBe("synthetic:morgan");
  });

  it("checks the cookie for revocation", async () => {
    verifySessionCookie.mockResolvedValue({ uid: "synthetic:morgan" });
    await verifySessionUid("cookie-value");
    expect(verifySessionCookie).toHaveBeenCalledWith("cookie-value", true);
  });

  it.each([
    "auth/argument-error",
    "auth/session-cookie-expired",
    "auth/session-cookie-revoked",
    "auth/user-disabled",
    "auth/user-not-found",
  ])("returns undefined when the cookie is invalid (%s)", async (code) => {
    verifySessionCookie.mockRejectedValue(
      Object.assign(new Error(code), { code }),
    );
    expect(await verifySessionUid("cookie-value")).toBeUndefined();
  });

  it("rejects when the cookie couldn't be checked", async () => {
    verifySessionCookie.mockRejectedValue(
      Object.assign(new Error("network"), { code: "app/network-error" }),
    );
    await expect(verifySessionUid("cookie-value")).rejects.toThrow("network");
  });

  it("returns undefined without calling Firebase when there is no cookie", async () => {
    expect(await verifySessionUid(undefined)).toBeUndefined();
    expect(verifySessionCookie).not.toHaveBeenCalled();
  });
});
