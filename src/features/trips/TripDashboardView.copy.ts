export const TRIP_DASHBOARD_COPY = {
  activeTripsHeading: "Active",
  gapCountLabel: (count: number) =>
    `${String(count)} ${count === 1 ? "gap" : "gaps"}`,
  pastTripsHeading: "Past",
  quickAccessCalendar: "Calendar",
  quickAccessDestinations: "Destinations",
  quickAccessHeading: "Quick Access",
  quickAccessNotifications: "Notifications",
  quickAccessTrips: "Trips",
} as const;
