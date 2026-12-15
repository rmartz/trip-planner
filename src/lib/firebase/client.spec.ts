import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockGetDatabase = vi.fn(() => ({ __db: true }));

vi.mock("firebase/app", () => ({
  getApps: () => [],
  initializeApp: () => ({ name: "[DEFAULT]" }),
}));

vi.mock("firebase/database", () => ({
  connectDatabaseEmulator: vi.fn(),
  getDatabase: () => mockGetDatabase(),
}));

// The config is read when the module loads, so import it after stubbing the env.
async function loadGetClientDatabase(databaseUrl: string) {
  vi.stubEnv("NEXT_PUBLIC_USE_FIREBASE_EMULATORS", "false");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_DATABASE_URL", databaseUrl);
  const { getClientDatabase } = await import("./client");
  return getClientDatabase;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("getClientDatabase", () => {
  it("returns undefined when the database URL is empty", async () => {
    const getClientDatabase = await loadGetClientDatabase("");
    expect(getClientDatabase()).toBeUndefined();
  });

  it("returns the database when a URL is configured", async () => {
    const getClientDatabase = await loadGetClientDatabase(
      "https://example-default-rtdb.firebaseio.com",
    );
    expect(getClientDatabase()).toEqual({ __db: true });
  });
});
