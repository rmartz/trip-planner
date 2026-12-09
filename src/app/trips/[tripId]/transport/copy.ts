export const TRANSPORT_PAGE_COPY = {
  actionFailed: (reason: string) => `Couldn't update transport: ${reason}`,
  driverPickerHeading: "Offer your seats",
  loadFailed: "Couldn't load transport. Try again later.",
  loading: "Loading transport…",
  pageTitle: "Transportation",
} as const;
