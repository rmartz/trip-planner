import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  LodgingGuestOfferStatus,
  type LodgingGuestStopSummary,
} from "@/features/lodging";
import { LODGING_GUEST_OVERVIEW_COPY } from "@/features/lodging/LodgingGuestOverviewView.copy";
import { LODGING_PLANNER_OVERVIEW_COPY } from "@/features/lodging/LodgingPlannerOverviewView.copy";
import type { Stop } from "@/lib/types/trip";
import { LODGING_PAGE_COPY } from "./copy";
import { LodgingPageView, type LodgingPageViewProps } from "./LodgingPageView";

afterEach(cleanup);

const STOP: Stop = {
  endDate: new Date("2027-01-12T00:00:00.000Z"),
  memberUids: ["me", "host"],
  name: "Seattle",
  order: 0,
  startDate: new Date("2027-01-07T00:00:00.000Z"),
  stopId: "stop-1",
  tripId: "trip-1",
};

const GUEST_SUMMARY: LodgingGuestStopSummary = {
  offers: [
    {
      bedCount: 2,
      hostName: "Sam",
      offerId: "uid-host",
      offerLabel: "Seattle",
      status: LodgingGuestOfferStatus.Pending,
    },
  ],
  sortedOwnLodging: false,
  stop: STOP,
};

function renderView(overrides: Partial<LodgingPageViewProps> = {}) {
  const props: LodgingPageViewProps = {
    currentStatus: undefined,
    guestSummary: GUEST_SUMMARY,
    onRespondToOffer: vi.fn(),
    onSaveOwnStatus: vi.fn(() => Promise.resolve()),
    onToggleMemberSortedOwn: vi.fn(),
    onToggleSortedOwn: vi.fn(),
    stop: STOP,
    ...overrides,
  };
  render(<LodgingPageView {...props} />);
  return props;
}

describe("LodgingPageView", () => {
  it("accepts an offer by its host", () => {
    const { onRespondToOffer } = renderView();
    fireEvent.click(
      screen.getByRole("button", {
        name: LODGING_GUEST_OVERVIEW_COPY.acceptOfferAriaLabel("Sam"),
      }),
    );
    expect(onRespondToOffer).toHaveBeenCalledWith("uid-host", true);
  });

  it("declines an offer by its host", () => {
    const { onRespondToOffer } = renderView();
    fireEvent.click(
      screen.getByRole("button", {
        name: LODGING_GUEST_OVERVIEW_COPY.declineOfferAriaLabel("Sam"),
      }),
    );
    expect(onRespondToOffer).toHaveBeenCalledWith("uid-host", false);
  });

  const PLANNER_SUMMARY = {
    demand: { haveOwn: 1, needLodging: 2, noReply: 0, sharing: 0 },
    stop: STOP,
    supply: [],
  };

  it("shows the planner overview for Planners", () => {
    renderView({ plannerSummary: PLANNER_SUMMARY });
    expect(
      screen.getByText(LODGING_PLANNER_OVERVIEW_COPY.heading),
    ).toBeDefined();
  });

  it("also shows a Planner the offers they were invited to", () => {
    renderView({ plannerSummary: PLANNER_SUMMARY });
    expect(screen.getByText(LODGING_GUEST_OVERVIEW_COPY.heading)).toBeDefined();
  });

  it("hides the offers section from a Planner with no offers", () => {
    renderView({
      guestSummary: { ...GUEST_SUMMARY, offers: [] },
      plannerSummary: PLANNER_SUMMARY,
    });
    expect(screen.queryByText(LODGING_GUEST_OVERVIEW_COPY.heading)).toBeNull();
  });

  it("shows an action error", () => {
    renderView({ actionError: "This offer is full" });
    expect(
      screen.getByText(LODGING_PAGE_COPY.actionFailed("This offer is full")),
    ).toBeDefined();
  });
});
