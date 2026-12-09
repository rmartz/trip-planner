import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LodgingStatus } from "@/lib/types/lodging";
import { type Stop, TripRole } from "@/lib/types/trip";

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return { ...actual, use: () => ({ tripId: "trip-1" }) };
});

vi.mock("@/hooks/use-auth", () => ({ useAuth: vi.fn() }));
vi.mock("@/hooks/use-stops", () => ({ useStops: vi.fn() }));

vi.mock("@/features/nav/AppShell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));

const viewSpy = vi.fn();
vi.mock("./LodgingPageView", () => ({
  LodgingPageView: (props: Record<string, unknown>) => {
    viewSpy(props);
    return <div>{props["hostPicker"] as ReactNode}</div>;
  },
}));

vi.mock("@/features/lodging/LodgingHostGuestPicker", () => ({
  LodgingHostGuestPicker: ({ stopId }: { stopId: string }) => (
    <div data-testid={`picker-${stopId}`} />
  ),
}));

vi.mock("@tanstack/react-query", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-query")>(
    "@tanstack/react-query",
  );
  return { ...actual, useQuery: vi.fn() };
});

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useStops } from "@/hooks/use-stops";
import LodgingPage from "./page";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const STOP: Stop = {
  endDate: new Date("2027-01-12T00:00:00.000Z"),
  memberUids: ["uid-host", "uid-guest"],
  name: "Seattle",
  order: 0,
  startDate: new Date("2027-01-07T00:00:00.000Z"),
  stopId: "stop-1",
  tripId: "trip-1",
};

function setup(uid: string, records: unknown[], role = TripRole.Guest) {
  vi.mocked(useAuth).mockReturnValue({ user: { uid } } as never);
  vi.mocked(useStops).mockReturnValue({
    data: { role, stops: [STOP] },
  } as never);
  vi.mocked(useQuery).mockImplementation(((options: {
    queryKey: readonly unknown[];
  }) => {
    const key = options.queryKey[0];
    if (key === "lodging") return { data: records };
    if (key === "trip-members") {
      return { data: [{ displayName: "Sam", uid: "uid-host" }] };
    }
    return { data: undefined };
  }) as never);

  render(
    <QueryClientProvider client={new QueryClient()}>
      <LodgingPage params={Promise.resolve({ tripId: "trip-1" })} />
    </QueryClientProvider>,
  );
}

function lastViewProps() {
  return viewSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;
}

describe("LodgingPage", () => {
  it("shows the host guest picker while the member is hosting", () => {
    setup("uid-host", [
      {
        guestCount: 2,
        status: LodgingStatus.SecuredCapacity,
        stopId: "stop-1",
        uid: "uid-host",
        updatedAt: new Date(),
      },
    ]);
    expect(screen.getByTestId("picker-stop-1")).toBeDefined();
  });

  it("names the host a member is staying with", () => {
    setup("uid-guest", [
      {
        sharingWithUid: "uid-host",
        status: LodgingStatus.SharingWith,
        stopId: "stop-1",
        uid: "uid-guest",
        updatedAt: new Date(),
      },
    ]);
    expect(lastViewProps()["sharingWithName"]).toBe("Sam");
  });

  it("gives Guests no planner summary", () => {
    setup("uid-guest", []);
    expect(lastViewProps()["plannerSummary"]).toBeUndefined();
  });
});
