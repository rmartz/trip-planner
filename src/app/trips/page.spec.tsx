import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import TripsPage from "./page";
import { TRIPS_PAGE_COPY } from "./copy";
import type { Trip } from "@/lib/types/trip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

vi.mock("next/navigation");
vi.mock("@/hooks/use-unread-count");
vi.mock("@/features/trips/use-trips");

import { useTrips } from "@/features/trips/use-trips";

function renderPage() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <TripsPage />
    </QueryClientProvider>,
  );
}

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    tripId: "trip-1",
    name: "Paris Trip",
    startDate: new Date("2026-08-01T12:00:00Z"),
    endDate: new Date("2026-08-08T12:00:00Z"),
    createdAt: new Date("2025-01-01T12:00:00Z"),
    createdBy: "uid-x",
    memberUids: ["uid-x"],
    inviteToken: "tok-1",
    ...overrides,
  };
}

describe("/trips offers a new trip", () => {
  it("links to New trip when the user already has trips", () => {
    vi.mocked(useTrips).mockReturnValue({
      isLoading: false,
      isError: false,
      data: [makeTrip()],
    } as unknown as ReturnType<typeof useTrips>);

    renderPage();
    expect(
      screen
        .getByRole("link", { name: TRIPS_PAGE_COPY.newTrip })
        .getAttribute("href"),
    ).toBe("/trips/new");
  });
});

describe("/trips is a top-level list page in the shared app shell", () => {
  it("renders the Upcoming section heading", () => {
    vi.mocked(useTrips).mockReturnValue({
      isLoading: false,
      isError: false,
      data: [makeTrip()],
    } as unknown as ReturnType<typeof useTrips>);

    renderPage();
    expect(screen.getByText(TRIPS_PAGE_COPY.upcomingHeading)).toBeDefined();
  });

  it("renders the Archived section heading when there are past trips", () => {
    const pastTrip = makeTrip({
      tripId: "trip-past",
      name: "Rome Trip",
      startDate: new Date("2024-01-01T12:00:00Z"),
      endDate: new Date("2024-01-08T12:00:00Z"),
    });

    vi.mocked(useTrips).mockReturnValue({
      isLoading: false,
      isError: false,
      data: [pastTrip],
    } as unknown as ReturnType<typeof useTrips>);

    renderPage();
    expect(screen.getByText(TRIPS_PAGE_COPY.archivedHeading)).toBeDefined();
  });

  it("renders the page title", () => {
    vi.mocked(useTrips).mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
    } as unknown as ReturnType<typeof useTrips>);

    renderPage();
    expect(screen.getByText(TRIPS_PAGE_COPY.pageTitle)).toBeDefined();
  });

  it("renders loading state", () => {
    vi.mocked(useTrips).mockReturnValue({
      isLoading: true,
      isError: false,
      data: undefined,
    } as unknown as ReturnType<typeof useTrips>);

    renderPage();
    expect(screen.getByText(TRIPS_PAGE_COPY.loadingText)).toBeDefined();
  });
});
