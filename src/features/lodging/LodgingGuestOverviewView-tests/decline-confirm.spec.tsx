import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  type LodgingGuestOffer,
  LodgingGuestOfferStatus,
  LodgingGuestOverviewView,
} from "../LodgingGuestOverviewView";
import { DECLINE_ACCEPTED_OFFER_CONFIRM_COPY } from "../DeclineAcceptedOfferConfirmView.copy";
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

function clickDecline() {
  fireEvent.click(
    screen.getByRole("button", {
      name: LODGING_GUEST_OVERVIEW_COPY.declineOfferAriaLabel("Priya"),
    }),
  );
}

function renderOffer(status: LodgingGuestOfferStatus) {
  const onDeclineOffer = vi.fn();
  renderView(status, onDeclineOffer);
  clickDecline();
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

describe("LodgingGuestOverviewView — declining an accepted offer", () => {
  it("asks for confirmation instead of declining at once", () => {
    const onDeclineOffer = renderOffer(LodgingGuestOfferStatus.Accepted);
    expect(onDeclineOffer).not.toHaveBeenCalled();
  });

  it("shows the confirmation for that offer", () => {
    renderOffer(LodgingGuestOfferStatus.Accepted);
    expect(
      screen.getByRole("alertdialog", {
        name: DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.title,
      }),
    ).toBeDefined();
  });

  it("declines the offer once confirmed", () => {
    const onDeclineOffer = renderOffer(LodgingGuestOfferStatus.Accepted);
    fireEvent.click(
      screen.getByRole("button", {
        name: DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.confirmButton,
      }),
    );
    expect(onDeclineOffer).toHaveBeenCalledWith("stop-42", "offer-99");
  });

  it("keeps the offer when the guest cancels", () => {
    const onDeclineOffer = renderOffer(LodgingGuestOfferStatus.Accepted);
    fireEvent.click(
      screen.getByRole("button", {
        name: DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.cancelButton,
      }),
    );
    expect(onDeclineOffer).not.toHaveBeenCalled();
  });

  it("closes the confirmation when the guest cancels", () => {
    renderOffer(LodgingGuestOfferStatus.Accepted);
    fireEvent.click(
      screen.getByRole("button", {
        name: DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.cancelButton,
      }),
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

describe("LodgingGuestOverviewView — offer changes while confirming", () => {
  it("closes the confirmation once the offer is no longer accepted", () => {
    const { rerender } = renderView(LodgingGuestOfferStatus.Accepted);
    clickDecline();
    rerenderWith(rerender, LodgingGuestOfferStatus.Pending);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("does not reopen when the offer is accepted again", () => {
    const { rerender } = renderView(LodgingGuestOfferStatus.Accepted);
    clickDecline();
    rerenderWith(rerender, LodgingGuestOfferStatus.Pending);
    rerenderWith(rerender, LodgingGuestOfferStatus.Accepted);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

describe("LodgingGuestOverviewView — declining a pending offer", () => {
  it("declines at once without asking", () => {
    const onDeclineOffer = renderOffer(LodgingGuestOfferStatus.Pending);
    expect(onDeclineOffer).toHaveBeenCalledWith("stop-42", "offer-99");
  });
});
