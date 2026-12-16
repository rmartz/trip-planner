import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  type LodgingGuestOffer,
  LodgingGuestOfferStatus,
  LodgingGuestOverviewView,
} from "../LodgingGuestOverviewView";
import { CANCEL_STAY_CONFIRM_COPY } from "../CancelStayConfirmView.copy";
import { LODGING_GUEST_OVERVIEW_COPY } from "../LodgingGuestOverviewView.copy";
import type { Stop } from "@/lib/types/trip";

afterEach(cleanup);

const STOP: Stop = {
  endDate: new Date("2026-08-05T00:00:00"),
  memberUids: ["uid-1", "uid-2"],
  name: "Paris",
  order: 0,
  startDate: new Date("2026-08-01T00:00:00"),
  stopId: "stop-42",
  tripId: "trip-1",
};

function makeOffer(status: LodgingGuestOfferStatus): LodgingGuestOffer {
  return {
    bedCount: 2,
    hostName: "Priya",
    offerId: "offer-99",
    offerLabel: "Spare room",
    status,
  };
}

function renderView(status: LodgingGuestOfferStatus, onDeclineOffer = vi.fn()) {
  return render(
    <LodgingGuestOverviewView
      stops={[
        { offers: [makeOffer(status)], sortedOwnLodging: false, stop: STOP },
      ]}
      onAcceptOffer={vi.fn()}
      onDeclineOffer={onDeclineOffer}
      onToggleSortedOwn={vi.fn()}
    />,
  );
}

function clickCancelStay() {
  fireEvent.click(
    screen.getByRole("button", {
      name: LODGING_GUEST_OVERVIEW_COPY.cancelStayAriaLabel("Priya"),
    }),
  );
}

function renderAcceptedAndCancel() {
  const onDeclineOffer = vi.fn();
  renderView(LodgingGuestOfferStatus.Accepted, onDeclineOffer);
  clickCancelStay();
  return onDeclineOffer;
}

function rerenderWith(
  rerender: (ui: ReactNode) => void,
  status: LodgingGuestOfferStatus,
) {
  rerender(
    <LodgingGuestOverviewView
      stops={[
        { offers: [makeOffer(status)], sortedOwnLodging: false, stop: STOP },
      ]}
      onAcceptOffer={vi.fn()}
      onDeclineOffer={vi.fn()}
      onToggleSortedOwn={vi.fn()}
    />,
  );
}

describe("LodgingGuestOverviewView — cancelling a stay", () => {
  it("labels the button as cancelling the stay once accepted", () => {
    renderView(LodgingGuestOfferStatus.Accepted);
    expect(
      screen.getByRole("button", {
        name: LODGING_GUEST_OVERVIEW_COPY.cancelStayAriaLabel("Priya"),
      }).textContent,
    ).toBe(LODGING_GUEST_OVERVIEW_COPY.cancelStayButton);
  });

  it("asks for confirmation instead of cancelling at once", () => {
    const onDeclineOffer = renderAcceptedAndCancel();
    expect(onDeclineOffer).not.toHaveBeenCalled();
  });

  it("names the host in the confirmation", () => {
    renderAcceptedAndCancel();
    expect(
      screen.getByRole("alertdialog", {
        name: CANCEL_STAY_CONFIRM_COPY.title("Priya"),
      }),
    ).toBeDefined();
  });

  it("cancels the stay once confirmed", () => {
    const onDeclineOffer = renderAcceptedAndCancel();
    fireEvent.click(
      screen.getByRole("button", {
        name: CANCEL_STAY_CONFIRM_COPY.confirmButton,
      }),
    );
    expect(onDeclineOffer).toHaveBeenCalledWith("stop-42", "offer-99");
  });

  it("keeps the stay when the guest backs out", () => {
    const onDeclineOffer = renderAcceptedAndCancel();
    fireEvent.click(
      screen.getByRole("button", {
        name: CANCEL_STAY_CONFIRM_COPY.cancelButton,
      }),
    );
    expect(onDeclineOffer).not.toHaveBeenCalled();
  });

  it("closes the confirmation when the guest backs out", () => {
    renderAcceptedAndCancel();
    fireEvent.click(
      screen.getByRole("button", {
        name: CANCEL_STAY_CONFIRM_COPY.cancelButton,
      }),
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

describe("LodgingGuestOverviewView — offer changes while confirming", () => {
  it("closes the confirmation once the offer is no longer accepted", () => {
    const { rerender } = renderView(LodgingGuestOfferStatus.Accepted);
    clickCancelStay();
    rerenderWith(rerender, LodgingGuestOfferStatus.Pending);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("does not reopen when the offer is accepted again", () => {
    const { rerender } = renderView(LodgingGuestOfferStatus.Accepted);
    clickCancelStay();
    rerenderWith(rerender, LodgingGuestOfferStatus.Pending);
    rerenderWith(rerender, LodgingGuestOfferStatus.Accepted);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

describe("LodgingGuestOverviewView — declining a pending offer", () => {
  it("labels the button Decline", () => {
    renderView(LodgingGuestOfferStatus.Pending);
    expect(
      screen.getByRole("button", {
        name: LODGING_GUEST_OVERVIEW_COPY.declineOfferAriaLabel("Priya"),
      }).textContent,
    ).toBe(LODGING_GUEST_OVERVIEW_COPY.declineOfferButton);
  });

  it("declines at once without asking", () => {
    const onDeclineOffer = vi.fn();
    renderView(LodgingGuestOfferStatus.Pending, onDeclineOffer);
    fireEvent.click(
      screen.getByRole("button", {
        name: LODGING_GUEST_OVERVIEW_COPY.declineOfferAriaLabel("Priya"),
      }),
    );
    expect(onDeclineOffer).toHaveBeenCalledWith("stop-42", "offer-99");
  });
});
