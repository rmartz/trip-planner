import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import DestinationsPage from "./page";
import { DESTINATION_CATALOG_COPY } from "@/features/destinations/DestinationCatalog.copy";
import { SHARE_DESTINATION_PICKER_COPY } from "@/features/destinations/ShareDestinationPickerView.copy";
import type { Destination } from "@/lib/types/destination";
import type { Trip } from "@/lib/types/trip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface ShellProps {
  children: ReactNode;
}

vi.mock("@/features/nav", () => ({
  AppShell: ({ children }: ShellProps) => children,
}));
vi.mock("@/features/destinations/use-destinations");
vi.mock("@/features/trips/use-trips");
vi.mock("@/hooks/use-auth");

import { useAuth } from "@/hooks/use-auth";
import { useDestinations } from "@/features/destinations/use-destinations";
import { useTrips } from "@/features/trips/use-trips";

function makeDestination(): Destination {
  return {
    destinationId: "dest-1",
    uid: "uid-alex",
    name: "Vancouver",
    seasonality: "spring",
    tripIds: [],
  };
}

function makeTrip(): Trip {
  return {
    tripId: "trip-1",
    name: "Paris Trip",
    startDate: new Date("2099-08-01T12:00:00Z"),
    endDate: new Date("2099-08-08T12:00:00Z"),
    createdAt: new Date("2025-01-01T12:00:00Z"),
    createdBy: "uid-alex",
    memberUids: ["uid-alex"],
    inviteToken: "tok-1",
  };
}

function mockTrips(trips: Trip[] | undefined) {
  vi.mocked(useTrips).mockReturnValue({
    data: trips,
    isLoading: trips === undefined,
  } as unknown as ReturnType<typeof useTrips>);
}

function setUp() {
  vi.mocked(useAuth).mockReturnValue({
    user: { uid: "uid-alex" },
  } as unknown as ReturnType<typeof useAuth>);
  vi.mocked(useDestinations).mockReturnValue({
    data: [makeDestination()],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useDestinations>);
  const fetchMock = vi.fn(() =>
    Promise.resolve(new Response(JSON.stringify({ accountMembers: [] }))),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Destinations catalog Share", () => {
  it("opens the share picker for the chosen destination", () => {
    setUp();
    mockTrips([]);
    render(<DestinationsPage />);
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    expect(
      screen.getByText(SHARE_DESTINATION_PICKER_COPY.heading),
    ).toBeDefined();
  });

  it("shows loading while trips are still loading", () => {
    setUp();
    mockTrips(undefined);
    render(<DestinationsPage />);
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    expect(
      screen.getByText(SHARE_DESTINATION_PICKER_COPY.loadingText),
    ).toBeDefined();
  });

  it("fetches members for trips that load after the picker opens", () => {
    const fetchMock = setUp();
    mockTrips(undefined);
    const { rerender } = render(<DestinationsPage />);
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    mockTrips([makeTrip()]);
    rerender(<DestinationsPage />);
    expect(fetchMock).toHaveBeenCalledWith("/api/trips/trip-1/members");
  });

  it("stops loading when a member fetch fails", async () => {
    const fetchMock = setUp();
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response("", { status: 500 })),
    );
    mockTrips([makeTrip()]);
    render(<DestinationsPage />);
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    expect(
      await screen.findByText(SHARE_DESTINATION_PICKER_COPY.noPlannersText),
    ).toBeDefined();
  });
});
