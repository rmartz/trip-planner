import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type {
  TransportGuestDirectionSummary,
  TransportPlannerDirectionSummary,
} from "@/features/transport";
import { TRANSPORT_GUEST_OVERVIEW_COPY } from "@/features/transport/TransportGuestOverviewView.copy";
import { TRANSPORT_PLANNER_OVERVIEW_COPY } from "@/features/transport/TransportPlannerOverviewView.copy";
import { TRANSPORT_STATUS_CARD_COPY } from "@/features/transport/TransportStatusCardView.copy";
import { TransportationStatus } from "@/lib/types/transportation";
import { TRANSPORT_PAGE_COPY } from "./copy";
import {
  TransportPageView,
  type TransportPageViewProps,
} from "./TransportPageView";

afterEach(cleanup);

const GUEST_DIRECTIONS: TransportGuestDirectionSummary[] = [
  {
    direction: "there",
    offers: [
      {
        driverName: "Marco",
        driverUid: "driver-1",
        routeName: "Coast road",
        seatsLeft: 2,
        status: "pending",
      },
    ],
  },
  { direction: "home", offers: [] },
];

const NO_OFFERS: TransportGuestDirectionSummary[] = [
  { direction: "there", offers: [] },
  { direction: "home", offers: [] },
];

const PLANNER_DIRECTIONS: TransportPlannerDirectionSummary[] = [
  {
    demand: { driving: 1, haveOwn: 2, needRide: 3, noReply: 0, riding: 0 },
    direction: "there",
    drivers: [],
    gapCount: 3,
    nonAccountMembers: [],
  },
];

function renderView(overrides: Partial<TransportPageViewProps> = {}) {
  const props: TransportPageViewProps = {
    directions: [{ direction: "there" }, { direction: "home" }],
    guestDirections: GUEST_DIRECTIONS,
    onRespondToSeat: vi.fn(),
    onSaveOwnStatus: vi.fn(() => Promise.resolve()),
    onToggleMemberSortedOwn: vi.fn(),
    ...overrides,
  };
  render(<TransportPageView {...props} />);
  return props;
}

describe("TransportPageView", () => {
  it("renders a status card per direction", () => {
    renderView();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: TRANSPORT_STATUS_CARD_COPY.directionHeadings.home,
      }),
    ).toBeDefined();
  });

  it("shows the planner overview for Planners", () => {
    renderView({ plannerDirections: PLANNER_DIRECTIONS });
    expect(
      screen.getByText(TRANSPORT_PLANNER_OVERVIEW_COPY.heading),
    ).toBeDefined();
  });

  it("hides the planner overview from guests", () => {
    renderView();
    expect(
      screen.queryByText(TRANSPORT_PLANNER_OVERVIEW_COPY.heading),
    ).toBeNull();
  });

  it("always shows a guest the offers section", () => {
    renderView({ guestDirections: NO_OFFERS });
    expect(
      screen.getByText(TRANSPORT_GUEST_OVERVIEW_COPY.heading),
    ).toBeDefined();
  });

  it("shows a Planner the offers they were given", () => {
    renderView({ plannerDirections: PLANNER_DIRECTIONS });
    expect(
      screen.getByText(TRANSPORT_GUEST_OVERVIEW_COPY.heading),
    ).toBeDefined();
  });

  it("hides the offers section from a Planner with no offers", () => {
    renderView({
      guestDirections: NO_OFFERS,
      plannerDirections: PLANNER_DIRECTIONS,
    });
    expect(
      screen.queryByText(TRANSPORT_GUEST_OVERVIEW_COPY.heading),
    ).toBeNull();
  });

  it("claims a seat through onRespondToSeat", () => {
    const { onRespondToSeat } = renderView();
    fireEvent.click(
      screen.getByRole("button", {
        name: TRANSPORT_GUEST_OVERVIEW_COPY.claimSeatAriaLabel("Marco"),
      }),
    );
    expect(onRespondToSeat).toHaveBeenCalledWith("there", "driver-1", true);
  });

  it("declines a seat through onRespondToSeat", () => {
    const { onRespondToSeat } = renderView();
    fireEvent.click(
      screen.getByRole("button", {
        name: TRANSPORT_GUEST_OVERVIEW_COPY.declineAriaLabel("Marco"),
      }),
    );
    expect(onRespondToSeat).toHaveBeenCalledWith("there", "driver-1", false);
  });

  it("shows an action error", () => {
    renderView({ actionError: "Your car is full" });
    expect(
      screen.getByText(TRANSPORT_PAGE_COPY.actionFailed("Your car is full")),
    ).toBeDefined();
  });

  it("renders a driver picker slot under its direction", () => {
    renderView({
      directions: [
        { direction: "there", driverPicker: <p>picker-slot</p> },
        { direction: "home" },
      ],
    });
    expect(screen.getByText("picker-slot")).toBeDefined();
  });

  it("titles the driver picker section", () => {
    renderView({
      directions: [
        { direction: "there", driverPicker: <p>picker-slot</p> },
        { direction: "home" },
      ],
    });
    expect(
      screen.getByText(TRANSPORT_PAGE_COPY.driverPickerHeading),
    ).toBeDefined();
  });

  it("shows a driver's spare seats on their status card", () => {
    renderView({
      directions: [
        {
          direction: "there",
          entry: {
            direction: "there",
            entryId: "me_there",
            routeName: "Coast road",
            seatCount: 3,
            status: TransportationStatus.DrivingWithSeats,
            uid: "me",
          },
          spareSeatCount: 1,
        },
        { direction: "home" },
      ],
    });
    expect(
      screen.getByText(TRANSPORT_STATUS_CARD_COPY.offeringSummary(3, 1)),
    ).toBeDefined();
  });

  it("omits the driver picker section without a picker", () => {
    renderView();
    expect(
      screen.queryByText(TRANSPORT_PAGE_COPY.driverPickerHeading),
    ).toBeNull();
  });
});
