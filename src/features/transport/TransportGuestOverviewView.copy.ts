import type { TransportDirection } from "@/lib/types/transportation";

export const TRANSPORT_GUEST_OVERVIEW_COPY = {
  claimSeatAriaLabel: (driverName: string) => `Claim a seat from ${driverName}`,
  claimSeatButton: "Claim a seat",
  declineAriaLabel: (driverName: string) => `Decline ${driverName}'s offer`,
  declineButton: "Decline",
  directionHeadings: {
    home: "Heading home",
    there: "Getting there",
  } satisfies Record<TransportDirection, string>,
  emptyOffersText: "No seat offers for you yet.",
  heading: "Seat offers",
  headingSubtext: "Drivers who offered you a seat",
  leaveAriaLabel: (driverName: string) => `Leave ${driverName}'s car`,
  leaveButton: "Leave",
  offerFrom: (driverName: string, routeName: string) =>
    routeName === "" ? driverName : `${driverName} · ${routeName}`,
  ridingLabel: "You're riding with this driver",
  seatsLeft: (n: number) =>
    n === 0 ? "Car is full" : `${String(n)} spare seat${n === 1 ? "" : "s"}`,
} as const;
