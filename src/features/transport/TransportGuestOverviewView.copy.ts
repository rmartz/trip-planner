export const TRANSPORT_GUEST_OVERVIEW_COPY = {
  claimSeatAriaLabel: (driverName: string) => `Claim a seat from ${driverName}`,
  claimSeatButton: "Claim a seat",
  emptyOffersText: "No seat offers visible for this leg yet.",
  heading: "Your transport",
  headingSubtext: "Seat offers visible to you for each leg",
  noLegsText: "No travel legs on this trip yet.",
  seatOfferLabel: (routeName: string) => `Visible to you · ${routeName}`,
  seatsAvailable: (n: number) =>
    `${n === 1 ? "seat" : "seats"} available · ${String(n)} ${n === 1 ? "spot" : "spots"} open`,
} as const;
