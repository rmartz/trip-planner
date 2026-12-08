import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ADMIN_EMULATOR_ENV,
  applyAdminEmulatorEnv,
  isEmulatorMode,
} from "./emulator";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isEmulatorMode", () => {
  it("is on in development when the flag is true", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_USE_FIREBASE_EMULATORS", "true");
    expect(isEmulatorMode()).toBe(true);
  });

  it("is off in a production build even when the flag is true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_USE_FIREBASE_EMULATORS", "true");
    expect(isEmulatorMode()).toBe(false);
  });

  it("is off when the flag is not exactly true", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_USE_FIREBASE_EMULATORS", "1");
    expect(isEmulatorMode()).toBe(false);
  });
});

describe("applyAdminEmulatorEnv", () => {
  it("fills an unset emulator host", () => {
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", undefined);
    applyAdminEmulatorEnv();
    expect(process.env["FIRESTORE_EMULATOR_HOST"]).toBe(
      ADMIN_EMULATOR_ENV.FIRESTORE_EMULATOR_HOST,
    );
  });

  it("keeps a host the developer set", () => {
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", "localhost:18080");
    applyAdminEmulatorEnv();
    expect(process.env["FIRESTORE_EMULATOR_HOST"]).toBe("localhost:18080");
  });
});
