import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/firebase/admin", () => ({ getAdminAuth: vi.fn() }));
vi.mock("@/lib/auth/session-cookie", () => ({
  SESSION_COOKIE_NAME: "session",
  verifySessionUid: vi.fn(),
}));

import { cookies } from "next/headers";
import { verifySessionUid } from "@/lib/auth/session-cookie";
import { GET } from "./route";

function mockSessionCookie(value: string | undefined) {
  vi.mocked(cookies).mockResolvedValue({
    get: (name: string) =>
      name === "session" && value !== undefined ? { value } : undefined,
  } as unknown as Awaited<ReturnType<typeof cookies>>);
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/auth/session", () => {
  it("verifies the session cookie it was sent", async () => {
    mockSessionCookie("cookie-value");
    vi.mocked(verifySessionUid).mockResolvedValue("synthetic:morgan");
    await GET();
    expect(verifySessionUid).toHaveBeenCalledWith("cookie-value");
  });

  it("returns the uid the session belongs to", async () => {
    mockSessionCookie("cookie-value");
    vi.mocked(verifySessionUid).mockResolvedValue("synthetic:morgan");
    const response = await GET();
    expect(await response.json()).toEqual({ uid: "synthetic:morgan" });
  });

  it("omits the uid when there is no valid session", async () => {
    mockSessionCookie(undefined);
    vi.mocked(verifySessionUid).mockResolvedValue(undefined);
    const response = await GET();
    expect(await response.json()).toEqual({});
  });

  it("answers 503 when the session couldn't be checked", async () => {
    mockSessionCookie("cookie-value");
    vi.mocked(verifySessionUid).mockRejectedValue(new Error("network"));
    const response = await GET();
    expect(response.status).toBe(503);
  });
});
