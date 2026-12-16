import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Trip } from "@/lib/types/trip";
import { formatDateRange } from "@/lib/trips/format";
import { APP_HEADER_COPY } from "@/features/nav/AppHeader.copy";
import { TripShellView } from "./TripShellView";
import { TRIP_SHELL_COPY } from "./TripShellView.copy";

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

function headerText() {
  return screen.getByTestId("app-header").textContent;
}

describe("TripShellView", () => {
  it("shows the trip's name as the header title", () => {
    render(
      <TripShellView trip={TRIP} pageTitle="Lodging" onBack={vi.fn()}>
        <p>body</p>
      </TripShellView>,
    );
    expect(headerText()).toContain("Iceland Ring Road");
  });

  it("shows the page title and the trip's dates on a subpage", () => {
    render(
      <TripShellView trip={TRIP} pageTitle="Lodging" onBack={vi.fn()}>
        <p>body</p>
      </TripShellView>,
    );
    expect(screen.getByTestId("app-header-subtitle").textContent).toBe(
      TRIP_SHELL_COPY.subtitle("Lodging", DATES),
    );
  });

  it("shows only the dates on the trip's main page", () => {
    render(
      <TripShellView trip={TRIP} onBack={vi.fn()}>
        <p>body</p>
      </TripShellView>,
    );
    expect(screen.getByTestId("app-header-subtitle").textContent).toBe(DATES);
  });

  it("falls back to the page title while the trip loads", () => {
    render(
      <TripShellView trip={undefined} pageTitle="Lodging" onBack={vi.fn()}>
        <p>body</p>
      </TripShellView>,
    );
    expect(headerText()).toContain("Lodging");
  });

  it("calls onBack from the back arrow", () => {
    const onBack = vi.fn();
    render(
      <TripShellView trip={TRIP} pageTitle="Lodging" onBack={onBack}>
        <p>body</p>
      </TripShellView>,
    );
    fireEvent.click(
      screen.getByRole("button", { name: APP_HEADER_COPY.ariaLabelGoBack }),
    );
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("renders the page body", () => {
    render(
      <TripShellView trip={TRIP} onBack={vi.fn()}>
        <p>page body</p>
      </TripShellView>,
    );
    expect(screen.getByText("page body")).toBeDefined();
  });
});
