import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  type TransportGuestDirectionSummary,
  TransportGuestOverviewView,
  type TransportGuestOverviewViewProps,
  type TransportSeatOffer,
} from "./TransportGuestOverviewView";
import { TRANSPORT_GUEST_OVERVIEW_COPY as COPY } from "./TransportGuestOverviewView.copy";
import { LEAVE_SEAT_CONFIRM_COPY as LEAVE_COPY } from "./LeaveSeatConfirmView.copy";

afterEach(cleanup);

function makeOffer(
  overrides: Partial<TransportSeatOffer> = {},
): TransportSeatOffer {
  return {
    driverName: "Marco",
    driverUid: "driver-1",
    routeName: "Coast road",
    seatsLeft: 3,
    status: "pending",
    ...overrides,
  };
}

function makeDirection(
  overrides: Partial<TransportGuestDirectionSummary> = {},
): TransportGuestDirectionSummary {
  return { direction: "there", offers: [makeOffer()], ...overrides };
}

function renderView(overrides: Partial<TransportGuestOverviewViewProps> = {}) {
  const props: TransportGuestOverviewViewProps = {
    directions: [makeDirection()],
    onClaimSeat: vi.fn(),
    onDeclineSeat: vi.fn(),
    ...overrides,
  };
  const { rerender } = render(<TransportGuestOverviewView {...props} />);
  return { ...props, rerender };
}

describe("TransportGuestOverviewView", () => {
  it("renders a section per direction", () => {
    renderView({
      directions: [
        makeDirection({ direction: "there" }),
        makeDirection({ direction: "home" }),
      ],
    });
    expect(
      screen.getAllByTestId("transport-guest-direction-section").length,
    ).toBe(2);
  });

  it("headings each section by direction", () => {
    renderView({ directions: [makeDirection({ direction: "home" })] });
    expect(screen.getByText(COPY.directionHeadings.home)).toBeDefined();
  });

  it("shows the empty text for a direction with no offers", () => {
    renderView({ directions: [makeDirection({ offers: [] })] });
    expect(screen.getByText(COPY.emptyOffersText)).toBeDefined();
  });

  it("shows the driver and route on an offer", () => {
    renderView();
    expect(
      screen.getByText(COPY.offerFrom("Marco", "Coast road")),
    ).toBeDefined();
  });

  it("shows only the driver's name when the route is blank", () => {
    renderView({
      directions: [makeDirection({ offers: [makeOffer({ routeName: "" })] })],
    });
    expect(screen.getByText("Marco")).toBeDefined();
  });

  it("shows the spare seats on a pending offer", () => {
    renderView({
      directions: [makeDirection({ offers: [makeOffer({ seatsLeft: 2 })] })],
    });
    expect(screen.getByText(COPY.seatsLeft(2))).toBeDefined();
  });

  it("claims a seat with the direction and driver", () => {
    const { onClaimSeat } = renderView({
      directions: [makeDirection({ direction: "home" })],
    });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.claimSeatAriaLabel("Marco") }),
    );
    expect(onClaimSeat).toHaveBeenCalledWith("home", "driver-1");
  });

  it("declines a pending offer with the direction and driver", () => {
    const { onDeclineSeat } = renderView();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.declineAriaLabel("Marco") }),
    );
    expect(onDeclineSeat).toHaveBeenCalledWith("there", "driver-1");
  });

  it("disables claiming when the car is full", () => {
    renderView({
      directions: [makeDirection({ offers: [makeOffer({ seatsLeft: 0 })] })],
    });
    const claim = screen.getByRole<HTMLButtonElement>("button", {
      name: COPY.claimSeatAriaLabel("Marco"),
    });
    expect(claim.disabled).toBe(true);
  });

  it("shows a full car as full", () => {
    renderView({
      directions: [makeDirection({ offers: [makeOffer({ seatsLeft: 0 })] })],
    });
    expect(screen.getByText(COPY.seatsLeft(0))).toBeDefined();
  });

  it("marks a ridden offer as riding", () => {
    renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    expect(screen.getByText(COPY.ridingLabel)).toBeDefined();
  });

  it("hides the claim button on a ridden offer", () => {
    renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    expect(
      screen.queryByRole("button", { name: COPY.claimSeatAriaLabel("Marco") }),
    ).toBeNull();
  });

  it("asks for confirmation before leaving a ridden car", () => {
    const { onDeclineSeat } = renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.leaveAriaLabel("Marco") }),
    );
    expect(onDeclineSeat).not.toHaveBeenCalled();
  });

  it("shows the leave confirmation when Leave is clicked", () => {
    renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.leaveAriaLabel("Marco") }),
    );
    expect(
      screen.getByRole("alertdialog", { name: LEAVE_COPY.title("Marco") }),
    ).toBeDefined();
  });

  it("leaves a ridden car once confirmed", () => {
    const { onDeclineSeat } = renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.leaveAriaLabel("Marco") }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: LEAVE_COPY.confirmButton }),
    );
    expect(onDeclineSeat).toHaveBeenCalledWith("there", "driver-1");
  });

  it("closes the confirmation when it is dismissed", () => {
    renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.leaveAriaLabel("Marco") }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: LEAVE_COPY.cancelButton }),
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("keeps the seat when the confirmation is dismissed", () => {
    const { onDeclineSeat } = renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.leaveAriaLabel("Marco") }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: LEAVE_COPY.cancelButton }),
    );
    expect(onDeclineSeat).not.toHaveBeenCalled();
  });

  it("drops the confirmation when the ride ends elsewhere", () => {
    const { rerender, ...props } = renderView({
      directions: [
        makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      ],
    });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.leaveAriaLabel("Marco") }),
    );
    rerender(
      <TransportGuestOverviewView
        {...props}
        directions={[makeDirection({ offers: [] })]}
      />,
    );
    rerender(
      <TransportGuestOverviewView
        {...props}
        directions={[
          makeDirection({ offers: [makeOffer({ status: "riding" })] }),
        ]}
      />,
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("declines a pending offer without confirmation", () => {
    const { onDeclineSeat } = renderView();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.declineAriaLabel("Marco") }),
    );
    expect(onDeclineSeat).toHaveBeenCalledWith("there", "driver-1");
  });
});
