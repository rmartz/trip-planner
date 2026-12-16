import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Trip } from "@/lib/types/trip";
import { TripSwitcherView } from "./TripSwitcherView";
import { TRIP_SWITCHER_COPY } from "./TripSwitcherView.copy";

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

const ICELAND = makeTrip();
const LISBON = makeTrip({
  tripId: "trip-2",
  name: "Lisbon weekend",
  startDate: new Date("2026-05-01T00:00:00"),
  endDate: new Date("2026-05-03T00:00:00"),
});

function openSwitcher(section = "/expenses", trips = [ICELAND, LISBON]) {
  render(
    <TripSwitcherView currentTrip={ICELAND} section={section} trips={trips} />,
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: TRIP_SWITCHER_COPY.triggerLabel("Iceland Ring Road"),
    }),
  );
}

function menuLink(name: string) {
  return screen.getByRole("menuitem", { name }).getAttribute("href");
}

describe("TripSwitcherView — trigger", () => {
  it("shows the current trip's name", () => {
    render(
      <TripSwitcherView currentTrip={ICELAND} section="" trips={[ICELAND]} />,
    );
    expect(screen.getByRole("button").textContent).toBe("Iceland Ring Road");
  });
});

describe("TripSwitcherView — trips", () => {
  it("links another trip to the same section", () => {
    openSwitcher("/expenses");
    expect(menuLink("Lisbon weekend")).toBe("/trips/trip-2/expenses");
  });

  it("links another trip's main page from the trip's main page", () => {
    openSwitcher("");
    expect(menuLink("Lisbon weekend")).toBe("/trips/trip-2");
  });

  it("lists the newest trip first", () => {
    openSwitcher();
    const names = screen
      .getAllByRole("menuitem")
      .map((item) => item.textContent);
    expect(names.slice(0, 2)).toEqual(["Iceland Ring Road", "Lisbon weekend"]);
  });

  it("lists the current trip before the user's trips load", () => {
    openSwitcher("/expenses", []);
    expect(menuLink("Iceland Ring Road")).toBe("/trips/trip-1/expenses");
  });

  it("marks the current trip", () => {
    openSwitcher();
    expect(
      screen
        .getByRole("menuitem", { name: "Iceland Ring Road" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });
});

describe("TripSwitcherView — other links", () => {
  it("links to all trips", () => {
    openSwitcher();
    expect(menuLink(TRIP_SWITCHER_COPY.allTrips)).toBe("/trips");
  });

  it("links to a new trip", () => {
    openSwitcher();
    expect(menuLink(TRIP_SWITCHER_COPY.newTrip)).toBe("/trips/new");
  });
});
