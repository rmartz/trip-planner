export const TRIP_DASHBOARD_COPY = {
  activeTripsHeading: "Active",
  emptyActiveTrips: "No active trips.",
  gapCountLabel: (count: number) =>
    `${String(count)} ${count === 1 ? "gap" : "gaps"}`,
  newTrip: "New trip",
  pastTripsHeading: "Past",
  quickAccessCalendar: "Calendar",
  quickAccessDestinations: "Destinations",
  quickAccessHeading: "Quick Access",
  quickAccessNotifications: "Notifications",
  quickAccessTrips: "Trips",
} as const;
