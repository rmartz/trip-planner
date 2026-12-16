import type { TransportDirection } from "@/lib/types/transportation";

export const TRANSPORT_STATUS_CARD_COPY = {
  cancel: "Cancel",
  directionHeadings: {
    home: "Heading home",
    there: "Getting there",
  } satisfies Record<TransportDirection, string>,
  drivingLabel: "Driving, no spare seats",
  drivingWithSeatsLabel: "Driving, with seats to offer",
  edit: "Change",
  fieldsetLegend: (heading: string) => `Your transport: ${heading}`,
  flyingOrOtherLabel: "Making my own way (flying, train…)",
  needTransportationLabel: "Need a ride",
  noStatus: "Not answered yet",
  offeringSummary: (seats: number, spare: number) =>
    `Driving · ${String(seats)} seat${seats === 1 ? "" : "s"} · ${String(spare)} spare`,
  ridingWithLabel: (driverName: string) => `Riding with ${driverName}`,
  routeLabel: "Route (optional)",
  routePlaceholder: "e.g. I-90 from Spokane",
  saveFailed: "Couldn't save your transport. Try again.",
  saving: "Saving…",
  seatCountLabel: "Seats for other members",
  statusPrefix: "Status:",
  updateTransport: "Update transport",
} as const;
