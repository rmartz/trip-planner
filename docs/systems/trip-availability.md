---
type: System
title: Trip Availability (Removed for the MVP)
description: Why the per-trip Availability UI was removed for the MVP, what replaces it (member arrival and departure dates), what backend is kept for the date poll, and why the poll will use a different way to enter dates.
resource: src/services/trip-availability.ts
tags: [trips, availability, mvp, date-poll, redirects]
timestamp: 2026-12-14
---

# Trip Availability (Removed for the MVP)

The trip Availability page (`/trips/{id}/availability`) let each member mark,
on a day-by-day grid, which days of the trip they could make. Its UI was
**removed for the MVP** (#752). Members record when they attend with their
arrival and departure dates on the Members page instead (#695); see
[Single-Destination Trips and Member Stays](single-destination-trips.md).

## Why

- For a single-destination MVP trip the grid and the member dates recorded the
  same thing: which of the trip's fixed days a member is there. The grid covered
  exactly the trip's start to end date.
- Member dates are what the person-night split (#682) will use. Nothing outside
  the Availability page read availability, and it had no path for members
  without an account.
- The two disagreed by default. Member dates treat no answer as the whole trip,
  while the grid listed the member as not yet responded.
- The grid's real job, picking the trip's dates before they are fixed, belongs
  to the date poll in the Group Decisions epic
  ([#626](https://github.com/rmartz/trip-planner/issues/626)).

## What was removed, and what is kept

- **Removed:** the page and `AvailabilityPageView`, the "Your availability"
  grid (`TripAvailabilityGridView`, `use-date-range-drag`), the group heatmap
  (`ScreenAvailabilityView`), the list of who hasn't answered
  (`AvailabilityResponsesView`), the hooks and helpers only they used
  (`use-trip-availability`, `src/features/trips/availability.ts`), and their
  stories and tests. The overview and app drawer no longer link to the page.
- **Redirected:** `next.config.ts` sends `/trips/:tripId/availability` to
  `/trips/:tripId` with a temporary redirect (307), so old links and bookmarks
  land on the trip page. It is not permanent because a date-poll page may take
  the path later.
- **Kept:** the `GET`/`PUT /api/trips/{tripId}/availability` route,
  `src/services/trip-availability.ts`, the `TripAvailability` types and
  Firestore schema, the stored data, and the seeded availability in the
  emulators. The date poll will likely reuse this data model. The route has no
  client caller until then.
- **Kept, now unused:** `src/lib/trips/conflicts.ts`, which marked days that
  clash with a member's other trips and days off. Only its tests call it now;
  the date poll may reuse it.

## The date poll will enter dates differently

The date poll is not expected to bring back the day-by-day grid. When a trip's
dates aren't fixed yet (for example "sometime in spring 2027"), picking single
days is too tedious for people marking week-long ranges across several months.
How people will enter dates is not decided yet; see
[#626](https://github.com/rmartz/trip-planner/issues/626).
