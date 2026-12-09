export const LODGING_STATUS_CARD_COPY = {
  cancel: "Cancel",
  edit: "Change",
  fieldsetLegend: (stopName: string) => `Your lodging for ${stopName}`,
  guestCountLabel: "Spare beds for other members",
  heading: "Your lodging",
  hostingSummary: (beds: number) =>
    `Hosting · ${String(beds)} spare bed${beds === 1 ? "" : "s"}`,
  needLodgingLabel: "Need a place",
  noStatus: "Not answered yet",
  save: "Save",
  saveFailed: "Couldn't save your lodging. Try again.",
  saving: "Saving…",
  securedCapacityLabel: "Have a place with room for others",
  securedPrivateLabel: "Have my own place",
  sharingWithLabel: (hostName: string) => `Staying with ${hostName}`,
  statusPrefix: "Status:",
} as const;
