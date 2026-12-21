export const LODGING_STATUS_CARD_COPY = {
  cancel: "Cancel",
  edit: "Change",
  fieldsetLegend: (stopName: string) => `Your lodging for ${stopName}`,
  guestCountLabel: "Beds for other members",
  guestsStaying: (names: string[]) => `Staying with you: ${names.join(", ")}`,
  heading: "Your lodging",
  hostingSummary: (beds: number, spare: number) =>
    `Hosting · ${String(beds)} bed${beds === 1 ? "" : "s"} · ${String(spare)} spare`,
  needLodgingLabel: "Need a place",
  noStatus: "Not answered yet",
  saveFailed: "Couldn't save your lodging. Try again.",
  saving: "Saving…",
  securedCapacityLabel: "Have a place with room for others",
  securedPrivateLabel: "Have my own place",
  sharingWithLabel: (hostName: string) => `Staying with ${hostName}`,
  statusPrefix: "Status:",
  updateLodging: "Update lodging",
} as const;
