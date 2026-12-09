import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { User } from "firebase/auth";
import type { Trip } from "@/lib/types/trip";

vi.mock("next/navigation");
vi.mock("@/components/auth/AuthProvider");
vi.mock("@/hooks/use-unread-count");
vi.mock("@/features/trips/use-trips");
vi.mock("@/services/auth");

import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/auth/AuthProvider";
import { useUnreadCount } from "@/hooks/use-unread-count";
import { useTrips } from "@/features/trips/use-trips";
import { deleteSession, signOut } from "@/services/auth";
import { AppShell } from "./AppShell";
import { APP_DRAWER_COPY } from "./AppDrawer.copy";
import { APP_HEADER_COPY } from "./AppHeader.copy";

const mockReplace = vi.fn();
const DAY_MS = 24 * 60 * 60 * 1000;

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    tripId: "trip-1",
    name: "Seattle Group Trip",
    startDate: new Date(Date.now() + 30 * DAY_MS),
    endDate: new Date(Date.now() + 35 * DAY_MS),
    createdAt: new Date("2025-01-01T12:00:00Z"),
    createdBy: "uid-alex",
    memberUids: ["uid-alex"],
    inviteToken: "tok-1",
    ...overrides,
  };
}

function mockTrips(trips: Trip[]) {
  vi.mocked(useTrips).mockReturnValue({
    data: trips,
  } as unknown as ReturnType<typeof useTrips>);
}

function renderHomeShell() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AppShell header={{ variant: "home", title: "Trip Planner" }}>
        <p>page body</p>
      </AppShell>
    </QueryClientProvider>,
  );
}

function openDrawer() {
  fireEvent.click(
    screen.getByRole("button", { name: APP_HEADER_COPY.ariaLabelOpenMenu }),
  );
}

beforeEach(() => {
  vi.mocked(useRouter).mockReturnValue({
    push: vi.fn(),
    replace: mockReplace,
  } as unknown as ReturnType<typeof useRouter>);
  vi.mocked(useAuthContext).mockReturnValue({
    user: { uid: "uid-jordan", email: "jordan@trip-planner.test" } as User,
    profile: undefined,
    loading: false,
  });
  vi.mocked(useUnreadCount).mockReturnValue(0);
  mockTrips([]);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("AppShell home header", () => {
  it("shows the signed-in user's live unread count on the bell", () => {
    vi.mocked(useUnreadCount).mockReturnValue(2);
    renderHomeShell();
    expect(screen.getByTestId("notification-badge").textContent).toBe("2");
  });

  it("subscribes to the unread count for the signed-in user", () => {
    renderHomeShell();
    expect(useUnreadCount).toHaveBeenCalledWith("uid-jordan");
  });
});

describe("AppShell drawer", () => {
  it("opens with the signed-in user's email", () => {
    renderHomeShell();
    openDrawer();
    expect(screen.getByText("jordan@trip-planner.test")).toBeDefined();
  });

  it("lists upcoming trips and omits past ones", () => {
    mockTrips([
      makeTrip({ tripId: "upcoming", name: "Seattle Group Trip" }),
      makeTrip({
        tripId: "past",
        name: "Old Trip",
        startDate: new Date(Date.now() - 20 * DAY_MS),
        endDate: new Date(Date.now() - 15 * DAY_MS),
      }),
    ]);
    renderHomeShell();
    openDrawer();
    expect(screen.getByText("Seattle Group Trip")).toBeDefined();
    expect(screen.queryByText("Old Trip")).toBeNull();
  });

  it("lists at most five upcoming trips, soonest first", () => {
    mockTrips(
      [9, 3, 7, 1, 5, 11].map((daysOut) =>
        makeTrip({
          tripId: `trip-${String(daysOut)}`,
          name: `Trip in ${String(daysOut)} days`,
          startDate: new Date(Date.now() + daysOut * DAY_MS),
          endDate: new Date(Date.now() + (daysOut + 1) * DAY_MS),
        }),
      ),
    );
    renderHomeShell();
    openDrawer();
    const names = screen
      .getAllByRole("link")
      .map((link) => link.textContent)
      .filter((text) => text.startsWith("Trip in"));
    expect(names).toEqual([
      "Trip in 1 days",
      "Trip in 3 days",
      "Trip in 5 days",
      "Trip in 7 days",
      "Trip in 9 days",
    ]);
  });

  it("closes after a nav link is chosen", async () => {
    renderHomeShell();
    openDrawer();
    fireEvent.click(screen.getByText(APP_DRAWER_COPY.navHome));
    await waitFor(() => {
      expect(screen.queryByText("jordan@trip-planner.test")).toBeNull();
    });
  });

  it("signs out and returns to /sign-in", async () => {
    vi.mocked(deleteSession).mockResolvedValue(undefined);
    vi.mocked(signOut).mockResolvedValue(undefined);
    renderHomeShell();
    openDrawer();
    fireEvent.click(
      screen.getByRole("button", { name: APP_DRAWER_COPY.signOut }),
    );
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/sign-in");
    });
  });

  it("shows an error when sign-out fails", async () => {
    vi.mocked(deleteSession).mockRejectedValue(new Error("network"));
    renderHomeShell();
    openDrawer();
    fireEvent.click(
      screen.getByRole("button", { name: APP_DRAWER_COPY.signOut }),
    );
    expect((await screen.findByRole("alert")).textContent).toBe(
      APP_DRAWER_COPY.signOutError,
    );
  });
});

describe("AppShell drilled header", () => {
  function renderDrilledShell() {
    const queryClient = new QueryClient();
    return render(
      <QueryClientProvider client={queryClient}>
        <AppShell
          header={{ variant: "drilled", title: "Settings", onBack: vi.fn() }}
        >
          <p>page body</p>
        </AppShell>
      </QueryClientProvider>,
    );
  }

  it("does not fetch trips for the drawer", () => {
    renderDrilledShell();
    expect(useTrips).not.toHaveBeenCalled();
  });

  it("does not subscribe to the unread count", () => {
    renderDrilledShell();
    expect(useUnreadCount).not.toHaveBeenCalled();
  });
});
