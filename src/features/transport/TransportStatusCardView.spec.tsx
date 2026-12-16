import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { TransportationStatus } from "@/lib/types/transportation";
import {
  TransportStatusCardView,
  type TransportStatusCardViewProps,
} from "./TransportStatusCardView";
import { TRANSPORT_STATUS_CARD_COPY as COPY } from "./TransportStatusCardView.copy";

afterEach(cleanup);

function renderCard(overrides: Partial<TransportStatusCardViewProps> = {}) {
  const onSave = vi.fn<TransportStatusCardViewProps["onSave"]>(() =>
    Promise.resolve(),
  );
  render(
    <TransportStatusCardView
      currentStatus={undefined}
      direction="there"
      onSave={onSave}
      {...overrides}
    />,
  );
  return { onSave };
}

function seatInput() {
  return screen.getByLabelText<HTMLInputElement>(COPY.seatCountLabel);
}

function saveButton() {
  return screen.getByRole<HTMLButtonElement>("button", {
    name: COPY.updateTransport,
  });
}

describe("TransportStatusCardView form", () => {
  it("shows the form when no status is set", () => {
    renderCard();
    expect(screen.getAllByRole("radio").length).toBe(4);
  });

  it("titles the card by direction", () => {
    renderCard({ direction: "home" });
    expect(screen.getByText(COPY.directionHeadings.home)).toBeDefined();
  });

  it("hides the seat input unless offering seats", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingLabel));
    expect(screen.queryByLabelText(COPY.seatCountLabel)).toBeNull();
  });

  it("shows the seat input when offering seats", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingWithSeatsLabel));
    expect(seatInput()).toBeDefined();
  });

  it("shows the route input when driving", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingLabel));
    expect(screen.getByLabelText(COPY.routeLabel)).toBeDefined();
  });

  it("shows the route input when offering seats", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingWithSeatsLabel));
    expect(screen.getByLabelText(COPY.routeLabel)).toBeDefined();
  });

  it("hides the route input when needing a ride", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.needTransportationLabel));
    expect(screen.queryByLabelText(COPY.routeLabel)).toBeNull();
  });

  it("disables Save until a status is picked", () => {
    renderCard();
    expect(saveButton().disabled).toBe(true);
  });
});

describe("TransportStatusCardView saving", () => {
  it("saves a status that needs no extras", async () => {
    const { onSave } = renderCard();
    fireEvent.click(screen.getByLabelText(COPY.needTransportationLabel));
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        status: TransportationStatus.NeedTransportation,
      });
    });
  });

  it("saves a driving status with its route", async () => {
    const { onSave } = renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingLabel));
    fireEvent.change(screen.getByLabelText(COPY.routeLabel), {
      target: { value: "I-90 from Spokane" },
    });
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        routeName: "I-90 from Spokane",
        status: TransportationStatus.Driving,
      });
    });
  });

  it("saves offered seats with the route", async () => {
    const { onSave } = renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingWithSeatsLabel));
    fireEvent.change(seatInput(), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText(COPY.routeLabel), {
      target: { value: "Coast road" },
    });
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        routeName: "Coast road",
        seatCount: 3,
        status: TransportationStatus.DrivingWithSeats,
      });
    });
  });

  it("blocks offering seats without a seat count", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingWithSeatsLabel));
    expect(saveButton().disabled).toBe(true);
  });

  it("blocks a seat count of 0", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingWithSeatsLabel));
    fireEvent.change(seatInput(), { target: { value: "0" } });
    expect(saveButton().disabled).toBe(true);
  });

  it("blocks a seat count above the maximum of 8", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingWithSeatsLabel));
    fireEvent.change(seatInput(), { target: { value: "9" } });
    expect(saveButton().disabled).toBe(true);
  });

  it("allows the maximum seat count of 8", () => {
    renderCard();
    fireEvent.click(screen.getByLabelText(COPY.drivingWithSeatsLabel));
    fireEvent.change(seatInput(), { target: { value: "8" } });
    expect(saveButton().disabled).toBe(false);
  });

  it("shows the server's reason when saving fails", async () => {
    renderCard({
      onSave: () =>
        Promise.reject(new Error("You already have 2 riders in your car")),
    });
    fireEvent.click(screen.getByLabelText(COPY.flyingOrOtherLabel));
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toBe(
        "You already have 2 riders in your car",
      );
    });
  });
});

describe("TransportStatusCardView summary", () => {
  it("shows no status summary while the form is open", () => {
    renderCard();
    expect(screen.queryByText(COPY.statusPrefix)).toBeNull();
  });

  it("summarizes driving without seats", () => {
    renderCard({ currentStatus: TransportationStatus.Driving });
    expect(screen.getByText(COPY.drivingLabel)).toBeDefined();
  });

  it("summarizes making their own way", () => {
    renderCard({ currentStatus: TransportationStatus.FlyingOrOther });
    expect(screen.getByText(COPY.flyingOrOtherLabel)).toBeDefined();
  });

  it("summarizes needing a ride", () => {
    renderCard({ currentStatus: TransportationStatus.NeedTransportation });
    expect(screen.getByText(COPY.needTransportationLabel)).toBeDefined();
  });

  it("summarizes offered seats with the spare ones", () => {
    renderCard({
      currentStatus: TransportationStatus.DrivingWithSeats,
      seatCount: 3,
      spareSeatCount: 2,
    });
    expect(screen.getByText(COPY.offeringSummary(3, 2))).toBeDefined();
  });

  it("counts every offered seat as spare until the riders are known", () => {
    renderCard({
      currentStatus: TransportationStatus.DrivingWithSeats,
      seatCount: 3,
    });
    expect(screen.getByText(COPY.offeringSummary(3, 3))).toBeDefined();
  });

  it("names the driver a member rides with", () => {
    renderCard({
      currentStatus: TransportationStatus.RidingWith,
      ridingWithName: "Marco",
    });
    expect(screen.getByText(COPY.ridingWithLabel("Marco"))).toBeDefined();
  });

  it("opens the form prefilled from the current status", () => {
    renderCard({
      currentStatus: TransportationStatus.DrivingWithSeats,
      routeName: "Coast road",
      seatCount: 4,
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.edit }));
    expect(seatInput().value).toBe("4");
  });

  it("starts an edit of a riding status with no option picked", () => {
    renderCard({ currentStatus: TransportationStatus.RidingWith });
    fireEvent.click(screen.getByRole("button", { name: COPY.edit }));
    expect(saveButton().disabled).toBe(true);
  });
});
