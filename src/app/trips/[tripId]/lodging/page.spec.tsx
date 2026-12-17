import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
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
import { LODGING_PAGE_COPY } from "./copy";
import LodgingPage from "./page";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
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

function setup(
  uid: string,
  records: unknown[],
  role = TripRole.Guest,
  stopsQuery: Record<string, unknown> = { data: { role, stops: [STOP] } },
  queryOverrides: Record<string, Record<string, unknown>> = {},
) {
  vi.mocked(useAuth).mockReturnValue({ user: { uid } } as never);
  vi.mocked(useStops).mockReturnValue(stopsQuery as never);
  vi.mocked(useQuery).mockImplementation(((options: {
    queryKey: readonly unknown[];
  }) => {
    const key = options.queryKey[0];
    if (typeof key === "string" && key in queryOverrides) {
      return queryOverrides[key];
    }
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

  it("names the guests staying with a hosting member", () => {
    setup("uid-guest", [
      {
        guestCount: 2,
        status: LodgingStatus.SecuredCapacity,
        stopId: "stop-1",
        uid: "uid-guest",
        updatedAt: new Date(),
      },
      {
        sharingWithUid: "uid-guest",
        status: LodgingStatus.SharingWith,
        stopId: "stop-1",
        uid: "uid-host",
        updatedAt: new Date(),
      },
    ]);
    expect(lastViewProps()["guestNames"]).toEqual(["Sam"]);
  });

  describe("a host's pending invitations", () => {
    const HOSTING = {
      guestCount: 2,
      invitedUids: ["uid-host", "uid-stale"],
      status: LodgingStatus.SecuredCapacity,
      stopId: "stop-1",
      uid: "uid-guest",
      updatedAt: new Date(),
    };

    const MEMBERS_LOADED = {
      data: [
        { displayName: "Sam", uid: "uid-host" },
        { displayName: "Taylor", uid: "uid-taylor" },
      ],
      isSuccess: true,
    };
    const INVITEES_LOADING = { isPending: true, isSuccess: false };

    it("names them as the guest picker lists them", () => {
      setup(
        "uid-guest",
        [{ ...HOSTING, invitedUids: ["uid-host", "uid-taylor"] }],
        TripRole.Guest,
        undefined,
        {
          "lodging-invitees": {
            data: { candidateUids: ["uid-host"], invitedUids: ["uid-host"] },
            isSuccess: true,
          },
          "trip-members": MEMBERS_LOADED,
        },
      );
      expect(lastViewProps()["invitedNames"]).toEqual(["Sam"]);
    });

    it("falls back to every invitation to a member until that list loads", () => {
      setup("uid-guest", [HOSTING], TripRole.Guest, undefined, {
        "lodging-invitees": INVITEES_LOADING,
        "trip-members": MEMBERS_LOADED,
      });
      expect(lastViewProps()["invitedNames"]).toEqual(["Sam"]);
    });

    it("falls back to every invitation to a member if that list fails", () => {
      setup("uid-guest", [HOSTING], TripRole.Guest, undefined, {
        "lodging-invitees": { isError: true, isSuccess: false },
        "trip-members": MEMBERS_LOADED,
      });
      expect(lastViewProps()["invitedNames"]).toEqual(["Sam"]);
    });

    it("falls back to every invitation while members are loading too", () => {
      setup("uid-guest", [HOSTING], TripRole.Guest, undefined, {
        "lodging-invitees": INVITEES_LOADING,
        "trip-members": { isPending: true, isSuccess: false },
      });
      expect(lastViewProps()["invitedNames"]).toEqual([
        "uid-host",
        "uid-stale",
      ]);
    });

    it("leaves out invitees already staying with the host", () => {
      setup(
        "uid-guest",
        [
          HOSTING,
          {
            sharingWithUid: "uid-guest",
            status: LodgingStatus.SharingWith,
            stopId: "stop-1",
            uid: "uid-host",
            updatedAt: new Date(),
          },
        ],
        TripRole.Guest,
        undefined,
        {
          "lodging-invitees": INVITEES_LOADING,
          "trip-members": MEMBERS_LOADED,
        },
      );
      expect(lastViewProps()["invitedNames"]).toEqual([]);
    });

    it("aren't fetched for a member who isn't hosting", () => {
      setup("uid-guest", [
        {
          status: LodgingStatus.NeedLodging,
          stopId: "stop-1",
          uid: "uid-guest",
          updatedAt: new Date(),
        },
      ]);
      const inviteesOptions = vi
        .mocked(useQuery)
        .mock.calls.map(
          ([options]) =>
            options as { enabled?: boolean; queryKey: readonly unknown[] },
        )
        .find((options) => options.queryKey[0] === "lodging-invitees");
      expect(inviteesOptions?.enabled).toBe(false);
    });
  });

  it("gives Guests no planner summary", () => {
    setup("uid-guest", []);
    expect(lastViewProps()["plannerSummary"]).toBeUndefined();
  });

  it("shows loading while the stop is loading", () => {
    setup("uid-guest", [], TripRole.Guest, { isPending: true });
    expect(screen.getByText(LODGING_PAGE_COPY.loading)).toBeDefined();
  });

  it("shows the load error when the trip has no stop", () => {
    setup("uid-guest", [], TripRole.Guest, {
      data: { role: TripRole.Guest, stops: [] },
    });
    expect(screen.getByRole("alert").textContent).toBe(
      LODGING_PAGE_COPY.loadFailed,
    );
  });

  it("shows the load error when the stop lookup fails", () => {
    // A refetch error keeps the cached stop, so only isError triggers this.
    setup("uid-guest", [], TripRole.Guest, {
      data: { role: TripRole.Guest, stops: [STOP] },
      isError: true,
    });
    expect(screen.getByRole("alert").textContent).toBe(
      LODGING_PAGE_COPY.loadFailed,
    );
  });

  it("shows loading while the lodging records load", () => {
    setup("uid-guest", [], TripRole.Guest, undefined, {
      lodging: { isPending: true },
    });
    expect(screen.getByText(LODGING_PAGE_COPY.loading)).toBeDefined();
  });

  it("shows the load error when the lodging records fail", () => {
    setup("uid-guest", [], TripRole.Guest, undefined, {
      lodging: { isError: true },
    });
    expect(screen.getByRole("alert").textContent).toBe(
      LODGING_PAGE_COPY.loadFailed,
    );
  });

  it("shows Planners loading while the overview loads", () => {
    setup("uid-host", [], TripRole.Planner, undefined, {
      "lodging-overview": { isPending: true },
    });
    expect(screen.getByText(LODGING_PAGE_COPY.loading)).toBeDefined();
  });

  it("ignores a failed overview for Guests", () => {
    setup("uid-guest", [], TripRole.Guest, undefined, {
      "lodging-overview": { isError: true },
    });
    expect(viewSpy).toHaveBeenCalled();
  });

  it("refuses to un-host through the sorted-own toggle", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    setup("uid-host", [
      {
        guestCount: 2,
        status: LodgingStatus.SecuredCapacity,
        stopId: "stop-1",
        uid: "uid-host",
        updatedAt: new Date(),
      },
    ]);
    act(() => {
      (lastViewProps()["onToggleSortedOwn"] as (sorted: boolean) => void)(
        false,
      );
    });
    expect(lastViewProps()["actionError"]).toBe(
      LODGING_PAGE_COPY.stopHostingViaCard,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
