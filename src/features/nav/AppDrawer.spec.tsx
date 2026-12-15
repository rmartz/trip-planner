import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AppDrawerView } from "./AppDrawerView";
import { APP_DRAWER_COPY } from "./AppDrawer.copy";
import { PHASE_PILL_COPY } from "@/features/trips/PhasePill.copy";
import { TripPhase } from "@/lib/types/trip";
import type { Trip } from "@/lib/types/trip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    tripId: "trip-1",
    name: "Paris Trip",
    startDate: new Date("2025-06-01T12:00:00Z"),
    endDate: new Date("2025-06-08T12:00:00Z"),
    createdAt: new Date("2025-01-01T12:00:00Z"),
    createdBy: "uid-x",
    memberUids: ["uid-x"],
    inviteToken: "tok-1",
    ...overrides,
  };
}

describe("AppDrawer user scope renders navigation sections", () => {
  it("renders the 'You' section heading", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText(APP_DRAWER_COPY.userSectionHeading)).toBeDefined();
  });

  it("renders the sign out button", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText(APP_DRAWER_COPY.signOut)).toBeDefined();
  });

  it("renders user email", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="traveler@example.com"
        upcomingTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText("traveler@example.com")).toBeDefined();
  });

  it("renders Trips nav item", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText(APP_DRAWER_COPY.navTrips)).toBeDefined();
  });

  it("renders the upcoming trips section heading when trips exist", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[makeTrip()]}
        onSignOut={vi.fn()}
      />,
    );
    expect(
      screen.getByText(APP_DRAWER_COPY.upcomingTripsSectionHeading),
    ).toBeDefined();
  });

  it("renders recent trip name in the list", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[makeTrip({ name: "Tokyo Adventure" })]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText("Tokyo Adventure")).toBeDefined();
  });
});

describe("AppDrawer trip scope renders trip navigation", () => {
  it("renders the 'This trip' section heading", () => {
    render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip({ name: "Paris Trip" })}
        otherTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText(APP_DRAWER_COPY.tripSectionHeading)).toBeDefined();
  });

  it("renders the active trip name", () => {
    render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip({ name: "Alps Adventure" })}
        otherTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText("Alps Adventure")).toBeDefined();
  });

  it("renders the sign out button", () => {
    render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip()}
        otherTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText(APP_DRAWER_COPY.signOut)).toBeDefined();
  });

  it("renders 'All trips' back link in switch section", () => {
    render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip()}
        otherTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText(APP_DRAWER_COPY.allTrips)).toBeDefined();
  });

  it("renders other trip names in switch section", () => {
    render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip({ tripId: "trip-1", name: "Paris Trip" })}
        otherTrips={[makeTrip({ tripId: "trip-2", name: "Japan Trip" })]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText("Japan Trip")).toBeDefined();
  });

  it("does not link to the removed availability page", () => {
    const { container } = render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip({ tripId: "trip-1" })}
        otherTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(
      container.querySelector('a[href="/trips/trip-1/availability"]'),
    ).toBeNull();
  });
});

describe("AppDrawer trip scope renders the active trip phase pill", () => {
  it("renders the phase copy for a planning-phase active trip", () => {
    render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip({
          endDate: new Date("2999-06-08T12:00:00Z"),
          memberUids: ["uid-x"],
        })}
        otherTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByText(PHASE_PILL_COPY[TripPhase.Planning])).toBeDefined();
  });

  it("renders the phase copy for a settling-up active trip", () => {
    render(
      <AppDrawerView
        scope="trip"
        userEmail="user@example.com"
        activeTrip={makeTrip({
          endDate: new Date("2000-06-08T12:00:00Z"),
          settledAt: undefined,
        })}
        otherTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(
      screen.getByText(PHASE_PILL_COPY[TripPhase.SettlingUp]),
    ).toBeDefined();
  });

  it("does not render a phase pill in user scope", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.queryByText(PHASE_PILL_COPY[TripPhase.Planning])).toBeNull();
  });
});

describe("AppDrawer user scope links home", () => {
  it("renders a Home nav item pointing at /", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        onSignOut={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("link", { name: new RegExp(APP_DRAWER_COPY.navHome) }),
    ).toHaveProperty("pathname", "/");
  });
});

describe("AppDrawer sign-out states", () => {
  it("calls onSignOut when sign out is clicked", () => {
    const onSignOut = vi.fn();
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        onSignOut={onSignOut}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: APP_DRAWER_COPY.signOut }),
    );
    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it("disables the button and shows progress while signing out", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        isSigningOut
        onSignOut={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: APP_DRAWER_COPY.signingOut }),
    ).toHaveProperty("disabled", true);
  });

  it("shows an error message when sign-out failed", () => {
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        signOutFailed
        onSignOut={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(
      APP_DRAWER_COPY.signOutError,
    );
  });
});

describe("AppDrawer reports navigation", () => {
  it("calls onNavigate when a nav link is clicked", () => {
    const onNavigate = vi.fn();
    render(
      <AppDrawerView
        scope="user"
        userEmail="user@example.com"
        upcomingTrips={[]}
        onNavigate={onNavigate}
        onSignOut={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(APP_DRAWER_COPY.navHome));
    expect(onNavigate).toHaveBeenCalledOnce();
  });
});
