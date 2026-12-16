export const LODGING_GUEST_OVERVIEW_COPY = {
  acceptOfferAriaLabel: (host: string) => `Accept offer from ${host}`,
  acceptOfferButton: "Accept offer",
  cancelStayAriaLabel: (host: string) => `Cancel your stay with ${host}`,
  cancelStayButton: "Cancel my stay",
  declineOfferAriaLabel: (host: string) => `Decline offer from ${host}`,
  declineOfferButton: "Decline",
  emptyOffersText: "No lodging offers visible for this stop yet.",
  heading: "Lodging offers",
  headingSubtext: "Offers visible to you for each stop",
  noStopsText: "No stops on this trip yet.",
  offerStatusAccepted: "Accepted",
  offerStatusDeclined: "Declined",
  offerStatusPending: "Pending",
  sortedOwnLodgingLabel: "I've sorted my own lodging for this stop",
  spareBedsLabel: (n: number) =>
    n === 0 ? "Full" : `${String(n)} spare bed${n === 1 ? "" : "s"}`,
} as const;
