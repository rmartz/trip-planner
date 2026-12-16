import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Trip } from "@/lib/types/trip";
import { formatDateRange } from "@/lib/trips/format";
import { APP_HEADER_COPY } from "@/features/nav/AppHeader.copy";
import { NOTIFICATION_BELL_COPY } from "@/features/nav/NotificationBell.copy";
import { TripShellView, type TripShellViewProps } from "./TripShellView";
import { TRIP_SHELL_COPY } from "./TripShellView.copy";
import { TRIP_SWITCHER_COPY } from "./TripSwitcherView.copy";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    tripId: "trip-1",
    name: "Iceland Ring Road",
    startDate: new Date("2026-08-01T00:00:00"),
    endDate: new Date("2026-08-14T00:00:00"),
    createdAt: new Date("2026-01-15T00:00:00"),
    createdBy: "uid-1",
    memberUids: ["uid-1"],
    inviteToken: "tok-1",
    ...overrides,
  };
}

const TRIP = makeTrip();
const DATES = formatDateRange(TRIP.startDate, TRIP.endDate);

function renderShell(overrides: Partial<TripShellViewProps> = {}) {
  return render(
    <TripShellView
      trip={TRIP}
      tripId="trip-1"
      pageTitle="Lodging"
      section="/lodging"
      trips={[TRIP]}
      unreadCount={0}
      onOpenNotifications={vi.fn()}
      {...overrides}
    >
      <p>page body</p>
    </TripShellView>,
  );
}

function backLink(label: string) {
  return screen.getByRole("link", {
    name: APP_HEADER_COPY.ariaLabelBackTo(label),
  });
}

describe("TripShellView — title", () => {
  it("shows the trip's name as the header title", () => {
    renderShell();
    expect(screen.getByTestId("app-header").textContent).toContain(
      "Iceland Ring Road",
    );
  });

  it("makes the trip's name the trip switcher", () => {
    renderShell();
    expect(
      screen.getByRole("button", {
        name: TRIP_SWITCHER_COPY.triggerLabel("Iceland Ring Road"),
      }),
    ).toBeDefined();
  });

  it("shows the page title and the trip's dates on a subpage", () => {
    renderShell();
    expect(screen.getByTestId("app-header-subtitle").textContent).toBe(
      TRIP_SHELL_COPY.subtitle("Lodging", DATES),
    );
  });

  it("shows only the dates on the trip's main page", () => {
    renderShell({ pageTitle: undefined });
    expect(screen.getByTestId("app-header-subtitle").textContent).toBe(DATES);
  });

  it("shows the page title as the subtitle while the trip loads", () => {
    renderShell({ trip: undefined });
    expect(screen.getByTestId("app-header-subtitle").textContent).toBe(
      "Lodging",
    );
  });
});

describe("TripShellView — back arrow", () => {
  it("links to the trip's main page by default", () => {
    renderShell();
    expect(backLink("Iceland Ring Road").getAttribute("href")).toBe(
      "/trips/trip-1",
    );
  });

  it("links to the given parent", () => {
    renderShell({
      parent: { href: "/trips/trip-1/expenses", label: "Expenses" },
    });
    expect(backLink("Expenses").getAttribute("href")).toBe(
      "/trips/trip-1/expenses",
    );
  });

  it("names the trip generically while it loads", () => {
    renderShell({ trip: undefined });
    expect(
      backLink(TRIP_SHELL_COPY.tripFallbackLabel).getAttribute("href"),
    ).toBe("/trips/trip-1");
  });
});

describe("TripShellView — notifications", () => {
  it("opens notifications from the bell", () => {
    const onOpenNotifications = vi.fn();
    renderShell({ onOpenNotifications });
    fireEvent.click(
      screen.getByRole("button", { name: NOTIFICATION_BELL_COPY.label }),
    );
    expect(onOpenNotifications).toHaveBeenCalledOnce();
  });
});

describe("TripShellView — body", () => {
  it("renders the page body", () => {
    renderShell();
    expect(screen.getByText("page body")).toBeDefined();
  });
});
