export const SCREEN_DESTINATIONS_TRIP_COPY = {
  addButton: "+ Add",
  attachedTo: (stopName: string) => `attached → ${stopName}`,
  emptyStateText: "No destinations attached yet.",
  errorText: "Failed to load destinations.",
  heading: "Candidate places",
  imagePlaceholderLabel: "img",
  loadingText: "Loading destinations…",
  subheading: "vote Yes / Maybe / No",
} as const;
