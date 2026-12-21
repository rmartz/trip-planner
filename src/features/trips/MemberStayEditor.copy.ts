export const MEMBER_STAY_EDITOR_COPY = {
  arrivalLabel: "Arrive",
  cancel: "Cancel",
  departureLabel: "Leave",
  editDates: "Change dates",
  errors: {
    departure_before_arrival: "Leaving must be on or after arriving.",
    invalid_date: "Enter a valid date.",
    outside_trip: "Dates must fall within the trip.",
  },
  nights: (count: number) =>
    count === 1 ? "1 night" : `${String(count)} nights`,
  save: "Update dates",
  saveFailed: "Couldn't save your dates. Try again.",
  wholeTrip: "Whole trip",
} as const;
