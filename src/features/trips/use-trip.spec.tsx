import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toDateKey } from "@/lib/dates";
import { useTrip } from "./use-trip";

const originalTz = process.env["TZ"];

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    status: 200,
    json: () => ({
      tripId: "trip-1",
      name: "Seattle",
      startDate: "2026-01-07",
      endDate: "2026-01-12",
      createdAt: "2025-12-01T10:00:00.000Z",
      createdBy: "uid-1",
      memberUids: ["uid-1"],
      inviteToken: "tok",
    }),
  } as unknown as Response);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (originalTz === undefined) delete process.env["TZ"];
  else process.env["TZ"] = originalTz;
});

describe("useTrip — calendar dates (#506)", () => {
  it("parses the start date as the same calendar day in a browser west of UTC", async () => {
    // Parsing "2026-01-07" as UTC midnight would land on Jan 6 here.
    process.env["TZ"] = "America/Los_Angeles";
    // Guard: the pin only works in a process-per-file pool, not worker threads.
    expect(new Date(2026, 0, 7).getTimezoneOffset()).toBeGreaterThan(0);
    const { result } = renderHook(() => useTrip("trip-1"), { wrapper });

    await waitFor(() => {
      expect(result.current.data).toBeDefined();
    });
    expect(toDateKey(result.current.data?.startDate ?? new Date(0))).toBe(
      "2026-01-07",
    );
  });

  it("parses the end date as the same calendar day in a browser west of UTC", async () => {
    process.env["TZ"] = "America/Los_Angeles";
    // Guard: the pin only works in a process-per-file pool, not worker threads.
    expect(new Date(2026, 0, 7).getTimezoneOffset()).toBeGreaterThan(0);
    const { result } = renderHook(() => useTrip("trip-1"), { wrapper });

    await waitFor(() => {
      expect(result.current.data).toBeDefined();
    });
    expect(toDateKey(result.current.data?.endDate ?? new Date(0))).toBe(
      "2026-01-12",
    );
  });
});
