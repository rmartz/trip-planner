export const ARCHIVE_PAGE_COPY = {
  deleteForeverButton: "Delete forever",
  emptyState: "No archived legs.",
  heading: "Archive",
  removedLegsHeading: (count: number) => `Removed legs · ${String(count)}`,
  restoreButton: "Restore",
  subtext: "soft-deleted · planner only",
} as const;
