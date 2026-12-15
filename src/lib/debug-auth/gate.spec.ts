import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isDebugUserMenuInBuild,
  isImpersonationAllowed,
  STAGING_PROJECT_ID,
} from "./gate";

const PRODUCTION_PROJECT_ID = "trip-planner-ae59d";

// Start from nothing set, so each test states everything that allows access.
beforeEach(() => {
  for (const key of [
    "FIREBASE_PROJECT_ID",
    "NEXT_PUBLIC_ENABLE_DEBUG_AUTH",
    "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
    "NEXT_PUBLIC_USE_FIREBASE_EMULATORS",
    "VERCEL_ENV",
  ]) {
    vi.stubEnv(key, undefined);
  }
  vi.stubEnv("NODE_ENV", "production");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isImpersonationAllowed", () => {
  it("allows a Vercel preview on the staging project", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("FIREBASE_PROJECT_ID", STAGING_PROJECT_ID);
    expect(isImpersonationAllowed()).toBe(true);
  });

  it("allows emulator mode", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_USE_FIREBASE_EMULATORS", "true");
    expect(isImpersonationAllowed()).toBe(true);
  });

  it.each([
    ["nothing is set", undefined, undefined],
    ["VERCEL_ENV is missing", undefined, STAGING_PROJECT_ID],
    ["VERCEL_ENV is production", "production", STAGING_PROJECT_ID],
    ["VERCEL_ENV is development", "development", STAGING_PROJECT_ID],
    ["the project is missing", "preview", undefined],
    ["the project is production", "preview", PRODUCTION_PROJECT_ID],
  ])("refuses when %s", (_case, vercelEnv, projectId) => {
    vi.stubEnv("VERCEL_ENV", vercelEnv);
    vi.stubEnv("FIREBASE_PROJECT_ID", projectId);
    expect(isImpersonationAllowed()).toBe(false);
  });

  it("refuses the emulator flag in a production build", () => {
    vi.stubEnv("NEXT_PUBLIC_USE_FIREBASE_EMULATORS", "true");
    expect(isImpersonationAllowed()).toBe(false);
  });
});

describe("isDebugUserMenuInBuild", () => {
  it("includes the menu when the flag is set on the staging project", () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEBUG_AUTH", "true");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", STAGING_PROJECT_ID);
    expect(isDebugUserMenuInBuild()).toBe(true);
  });

  it("includes the menu in emulator mode", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_USE_FIREBASE_EMULATORS", "true");
    expect(isDebugUserMenuInBuild()).toBe(true);
  });

  it.each([
    ["nothing is set", undefined, undefined],
    ["the flag is missing", undefined, STAGING_PROJECT_ID],
    ["the project is production", "true", PRODUCTION_PROJECT_ID],
  ])("leaves the menu out when %s", (_case, flag, projectId) => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEBUG_AUTH", flag);
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", projectId);
    expect(isDebugUserMenuInBuild()).toBe(false);
  });
});
