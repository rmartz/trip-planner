import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const page = () => (
    <QueryClientProvider client={queryClient}>
      <DestinationsPage />
    </QueryClientProvider>
  );
  const view = render(page());
  return {
    rerender: () => {
      view.rerender(page());
    },
  };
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
    renderPage();
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    expect(
      screen.getByText(SHARE_DESTINATION_PICKER_COPY.heading),
    ).toBeDefined();
  });

  it("shows loading while trips are still loading", () => {
    setUp();
    mockTrips(undefined);
    renderPage();
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    expect(
      screen.getByText(SHARE_DESTINATION_PICKER_COPY.loadingText),
    ).toBeDefined();
  });

  it("loads members for trips that arrive after the picker opens", async () => {
    setUp();
    mockTrips(undefined);
    const { rerender } = renderPage();
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    mockTrips([makeTrip()]);
    rerender();
    expect(
      await screen.findByText(SHARE_DESTINATION_PICKER_COPY.noPlannersText),
    ).toBeDefined();
  });

  it("shows a load error when a member fetch fails", async () => {
    const fetchMock = setUp();
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response("", { status: 500 })),
    );
    mockTrips([makeTrip()]);
    renderPage();
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    expect(
      await screen.findByText(SHARE_DESTINATION_PICKER_COPY.loadErrorText),
    ).toBeDefined();
  });

  it("retries a failed member load when the picker is reopened", async () => {
    const fetchMock = setUp();
    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(new Response("", { status: 500 })),
    );
    mockTrips([makeTrip()]);
    renderPage();
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    await screen.findByText(SHARE_DESTINATION_PICKER_COPY.loadErrorText);
    fireEvent.click(
      screen.getByText(SHARE_DESTINATION_PICKER_COPY.cancelButton),
    );
    fireEvent.click(screen.getByText(DESTINATION_CATALOG_COPY.shareButton));
    expect(
      await screen.findByText(SHARE_DESTINATION_PICKER_COPY.noPlannersText),
    ).toBeDefined();
  });
});
