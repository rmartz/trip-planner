---
type: System
title: Single-Destination Trips and Member Stays
description: How MVP trips keep the stop/leg data model while the UI treats each trip as one stop, and how optional per-member arrival and departure dates feed person-nights.
resource: src/lib/trips/stay.ts
tags: [trips, stops, members, lodging, expenses]
timestamp: 2026-12-14
---

# Single-Destination Trips and Member Stays

MVP trips are single-destination (#684). The Firestore model still has
`stops` and `legs` subcollections, so multi-stop trips can return later
without a migration, but the UI treats a trip as having exactly one stop.

## The single stop

- `createTripForUser` (`src/services/trips.ts`) writes the trip, its creator's
  member document and **one stop** in the same batch. The stop takes the trip's
  name and dates and starts with the same `memberUids`, so the
  [memberUids fan-out invariant](member-uids-fan-out.md) holds from the first
  write.
- `useTripStop(tripId)` from `@/features/trips` resolves the stop instead of
  showing a stop picker. The expense pre-fill uses it, and so do the
  [lodging page](lodging.md) and the schedule builder at
  `/trips/[tripId]/schedule/build` (the older `schedule/[stopId]/build` route
  still works). Nothing links to the builder yet; #681 wires up the schedule
  page. `useTripStop` returns the first stop by `order`, so older trips with
  several stops still load and their data is not deleted.
- Trips created before the single stop was added and never given one on the
  structure page have no stop, so these pages show no stop-based content for
  them (the lodging page shows its load error). The app is pre-launch, so
  stored data is not migrated to give them one.
- The structure page (`/trips/[tripId]/structure`) and leg archive
  (`/trips/[tripId]/archive`) still exist but nothing links to them: not the
  trip overview, the drawer, the invite join redirect (it opens the trip
  overview) or the leg-removed notification (it also opens the overview).
- The trip has no date-edit path today. If one is added, it must also update
  the stop's dates.

## Member stays

Stop attendance is replaced by optional **arrival and departure dates** per
member, stored as `"YYYY-MM-DD"` keys (`toDateKey`) on
`trips/{tripId}/members/{uid}` and `trips/{tripId}/nonAccountMembers/{id}`:

| Fields set           | Meaning                              |
| -------------------- | ------------------------------------ |
| neither              | attends the whole trip               |
| `arrivalDate` only   | from that day until the trip ends    |
| `departureDate` only | from the trip's start until that day |
| both                 | between the two days                 |

`PUT /api/trips/{tripId}/members/{memberId}/stay` replaces both dates: an
omitted date is deleted. Members set their own dates, and Planners also set
them for non-account members, who can't sign in. The service
(`src/services/member-stay.ts`) rejects dates outside the trip and a departure
before the arrival. The members page edits dates with `MemberStayEditor`,
which stores a date equal to the trip's boundary as absent, so "whole trip"
keeps following the trip.

Member dates are the only record of who attends which days. The trip
Availability grid recorded the same thing and was removed for the MVP; see
[Trip Availability (Removed for the MVP)](trip-availability.md).

`GET /api/trips/{tripId}` sends the trip's dates as `"YYYY-MM-DD"` keys and
`useTrip` parses them as local midnight, so `toDateKey(trip.startDate)` and
`toDateKey(trip.endDate)` give the same range the service validates against in
any browser zone. The members page bounds the stay editor this way.

Nothing claims a non-account member yet. Whatever adds claiming must copy the
member's stay dates onto the claimant's member document, and rewrite the
`nonAccountMemberId` to the claimant's uid in expenses' `participantUids` and
participant amount/share maps.

`countStayNights(stay, range)` in `src/lib/trips/stay.ts` returns a member's
nights: the days between their resolved arrival and departure, clamped to the
trip. The usage-share lodging split (#682) uses it to weigh members by
person-nights, and must handle a trip where every member stays 0 nights.

## Expense pre-fill

The expenses list offers one quick-add shortcut, **All trip members**. It
selects every account and non-account member and links the expense to the
trip's stop. The expenses API accepts non-account members as participants
(`getTripParticipantIds`), but the payer must be an account member. The per-leg shortcut is no longer shown.
