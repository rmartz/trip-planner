export const LODGING_PAGE_COPY = {
  actionFailed: (reason: string) => `Couldn't update lodging: ${reason}`,
  hostPickerHeading: "Invite members to stay with you",
  loadFailed: "Couldn't load lodging. Try again later.",
  loading: "Loading lodging…",
  pageTitle: "Lodging",
  stopHostingViaCard:
    "You're hosting guests. To stop hosting, change your status above.",
} as const;
