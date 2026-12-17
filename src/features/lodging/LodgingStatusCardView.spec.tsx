import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { LodgingStatus } from "@/lib/types/lodging";
import type { Stop } from "@/lib/types/trip";
import {
  LodgingStatusCardView,
  type LodgingStatusCardViewProps,
} from "./LodgingStatusCardView";
import { LODGING_STATUS_CARD_COPY as COPY } from "./LodgingStatusCardView.copy";
import { STOP_HOSTING_CONFIRM_COPY } from "./StopHostingConfirmView.copy";

afterEach(cleanup);

function makeStop(overrides: Partial<Stop> = {}): Stop {
  return {
    stopId: "stop-1",
    tripId: "trip-1",
    name: "Seattle",
    startDate: new Date("2027-01-07T00:00:00Z"),
    endDate: new Date("2027-01-12T00:00:00Z"),
    order: 0,
    memberUids: ["user-1"],
    ...overrides,
  };
}

function renderCard(overrides: Partial<LodgingStatusCardViewProps> = {}) {
  const onSave = vi.fn<LodgingStatusCardViewProps["onSave"]>(() =>
    Promise.resolve(),
  );
  render(
    <LodgingStatusCardView
      currentStatus={undefined}
      onSave={onSave}
      stop={makeStop()}
      {...overrides}
    />,
  );
  return { onSave };
}

describe("LodgingStatusCardView", () => {
  it("offers only the statuses a member picks for themselves", () => {
    renderCard();
    expect(screen.getAllByRole("radio").length).toBe(3);
  });

  it("saves a chosen status", async () => {
    const { onSave } = renderCard();
    fireEvent.click(screen.getByLabelText(COPY.securedPrivateLabel));
    fireEvent.click(screen.getByRole("button", { name: COPY.updateLodging }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        status: LodgingStatus.SecuredPrivate,
      });
    });
  });

  it("asks a host how many beds they have and saves them", async () => {
    const { onSave } = renderCard();
    fireEvent.click(screen.getByLabelText(COPY.securedCapacityLabel));
    fireEvent.change(screen.getByLabelText(COPY.guestCountLabel), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.updateLodging }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        guestCount: 3,
        status: LodgingStatus.SecuredCapacity,
      });
    });
  });

  it("blocks hosting without a bed count", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.securedCapacityLabel));
    const save = screen.getByRole("button", { name: COPY.updateLodging });
    expect((save as HTMLButtonElement).disabled).toBe(true);
  });

  it("summarizes a host's beds and how many are still spare", () => {
    renderCard({
      currentStatus: LodgingStatus.SecuredCapacity,
      guestCount: 4,
      spareBedCount: 2,
    });
    expect(screen.getByText(COPY.hostingSummary(4, 2))).toBeDefined();
  });

  it("lists the guests staying with a host", () => {
    renderCard({
      currentStatus: LodgingStatus.SecuredCapacity,
      guestCount: 4,
      guestNames: ["Jordan", "Taylor"],
      spareBedCount: 2,
    });
    expect(
      screen.getByText(COPY.guestsStaying(["Jordan", "Taylor"])),
    ).toBeDefined();
  });

  it("leaves out the guest list while nobody is staying with the host", () => {
    renderCard({
      currentStatus: LodgingStatus.SecuredCapacity,
      guestCount: 4,
      guestNames: [],
      spareBedCount: 4,
    });
    expect(screen.queryByText(/Staying with you/)).toBeNull();
  });

  it("leaves out the guest list once the member stops hosting", () => {
    renderCard({
      currentStatus: LodgingStatus.SecuredPrivate,
      guestNames: ["Jordan"],
    });
    expect(screen.queryByText(/Staying with you/)).toBeNull();
  });

  it("names the host a member is staying with", () => {
    renderCard({
      currentStatus: LodgingStatus.SharingWith,
      sharingWithName: "Sam",
    });
    expect(screen.getByText(COPY.sharingWithLabel("Sam"))).toBeDefined();
  });

  it("opens the form prefilled from the current status", () => {
    renderCard({
      currentStatus: LodgingStatus.SecuredCapacity,
      guestCount: 2,
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.edit }));
    expect(
      screen.getByLabelText<HTMLInputElement>(COPY.guestCountLabel).value,
    ).toBe("2");
  });

  it("shows the server's reason when saving fails", async () => {
    renderCard({
      onSave: () =>
        Promise.reject(new Error("You already have 2 guests sharing with you")),
    });
    fireEvent.click(screen.getByLabelText(COPY.needLodgingLabel));
    fireEvent.click(screen.getByRole("button", { name: COPY.updateLodging }));
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toBe(
        "You already have 2 guests sharing with you",
      );
    });
  });

  describe("stopping hosting", () => {
    function stopHosting(overrides: Partial<LodgingStatusCardViewProps>) {
      const rendered = renderCard({
        currentStatus: LodgingStatus.SecuredCapacity,
        guestCount: 2,
        ...overrides,
      });
      fireEvent.click(screen.getByRole("button", { name: COPY.edit }));
      fireEvent.click(screen.getByLabelText(COPY.needLodgingLabel));
      fireEvent.click(screen.getByRole("button", { name: COPY.updateLodging }));
      return rendered;
    }

    it("saves straight away with no guests or pending invites", async () => {
      const { onSave } = stopHosting({});
      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith({
          status: LodgingStatus.NeedLodging,
        });
      });
    });

    it("asks first while invites are pending", () => {
      const { onSave } = stopHosting({ invitedNames: ["Morgan"] });
      expect(screen.getByRole("alertdialog")).toBeDefined();
      expect(onSave).not.toHaveBeenCalled();
    });

    it("asks first while guests are staying", () => {
      const { onSave } = stopHosting({ guestNames: ["Taylor"] });
      expect(screen.getByRole("alertdialog")).toBeDefined();
      expect(onSave).not.toHaveBeenCalled();
    });

    it("covers guests and pending invites in one warning", () => {
      stopHosting({ guestNames: ["Taylor"], invitedNames: ["Morgan"] });
      expect(screen.getAllByRole("alertdialog").length).toBe(1);
      expect(
        screen.getByText(STOP_HOSTING_CONFIRM_COPY.guestsReleased(["Taylor"])),
      ).toBeDefined();
      expect(
        screen.getByText(
          STOP_HOSTING_CONFIRM_COPY.invitesWithdrawn(["Morgan"]),
        ),
      ).toBeDefined();
    });

    it("locks the choice while the host confirms", () => {
      stopHosting({ invitedNames: ["Morgan"] });
      expect(
        screen.getByLabelText<HTMLInputElement>(COPY.securedPrivateLabel)
          .disabled,
      ).toBe(true);
    });

    it("saves once the host confirms", async () => {
      const { onSave } = stopHosting({ invitedNames: ["Morgan"] });
      fireEvent.click(
        screen.getByRole("button", {
          name: STOP_HOSTING_CONFIRM_COPY.confirmButton,
        }),
      );
      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith({
          status: LodgingStatus.NeedLodging,
        });
      });
    });

    it("saves nothing when the host keeps hosting", () => {
      const { onSave } = stopHosting({ guestNames: ["Taylor"] });
      fireEvent.click(
        screen.getByRole("button", {
          name: STOP_HOSTING_CONFIRM_COPY.cancelButton,
        }),
      );
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(onSave).not.toHaveBeenCalled();
    });

    it("returns the form to hosting when the host keeps hosting", () => {
      stopHosting({ guestNames: ["Taylor"] });
      fireEvent.click(
        screen.getByRole("button", {
          name: STOP_HOSTING_CONFIRM_COPY.cancelButton,
        }),
      );
      const hosting = screen.getByRole<HTMLInputElement>("radio", {
        name: new RegExp(COPY.securedCapacityLabel),
      });
      expect(hosting.checked).toBe(true);
    });

    it("puts focus back on the form when the host keeps hosting", () => {
      stopHosting({ guestNames: ["Taylor"] });
      fireEvent.click(
        screen.getByRole("button", {
          name: STOP_HOSTING_CONFIRM_COPY.cancelButton,
        }),
      );
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: COPY.updateLodging }),
      );
    });

    it("doesn't ask when a host only changes their beds", async () => {
      const { onSave } = renderCard({
        currentStatus: LodgingStatus.SecuredCapacity,
        guestCount: 2,
        guestNames: ["Taylor"],
      });
      fireEvent.click(screen.getByRole("button", { name: COPY.edit }));
      fireEvent.change(screen.getByLabelText(COPY.guestCountLabel), {
        target: { value: "3" },
      });
      fireEvent.click(screen.getByRole("button", { name: COPY.updateLodging }));
      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith({
          guestCount: 3,
          status: LodgingStatus.SecuredCapacity,
        });
      });
    });
  });
});
