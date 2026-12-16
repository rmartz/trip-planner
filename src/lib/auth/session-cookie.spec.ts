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

  it("returns undefined when the cookie fails verification", async () => {
    verifySessionCookie.mockRejectedValue(new Error("revoked"));
    expect(await verifySessionUid("cookie-value")).toBeUndefined();
  });

  it("returns undefined without calling Firebase when there is no cookie", async () => {
    expect(await verifySessionUid(undefined)).toBeUndefined();
    expect(verifySessionCookie).not.toHaveBeenCalled();
  });
});
