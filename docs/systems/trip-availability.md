---
type: System
title: Trip Availability (Hidden for the MVP)
description: Why the per-trip Availability page is hidden for the MVP, what replaces it (member arrival and departure dates), and which code and data are kept for the date poll.
resource: src/app/trips/[tripId]/availability/page.tsx
tags: [trips, availability, mvp, redirects]
timestamp: 2026-12-14
---

# Trip Availability (Hidden for the MVP)

The trip Availability page (`/trips/{id}/availability`) lets each member mark
which days of the trip they can make on a grid. It is **hidden for the MVP**
(#752). Members record when they attend with their arrival and departure dates
on the Members page instead (#695); see
[Single-Destination Trips and Member Stays](single-destination-trips.md).

## Why

- For a single-destination MVP trip the grid and the member dates record the
  same thing: which of the trip's fixed days a member is there. The grid covers
  exactly the trip's start to end date.
- Only member dates feed anything else: the person-night splits (#682). Nothing
  outside the Availability page reads availability, and it has no path for
  members without an account.
- The two disagree by default. Member dates treat no answer as the whole trip;
  the grid shows "no response".
- The grid's real job, picking the trip's dates before they are fixed, belongs
  to the date poll in the Group Decisions epic (#631, #632).

## What is hidden, and what is kept

- **Hidden:** the Availability entries in the trip overview
  (`TripOverviewPageView`) and in the app drawer (`AppDrawerView`).
- **Redirected:** `next.config.ts` sends `/trips/:tripId/availability` to
  `/trips/:tripId` with a temporary redirect (307), so old links and bookmarks
  land on the trip page. It is not permanent because the page comes back.
- **Kept, unreachable from the UI:** the page and `AvailabilityPageView`, the
  grid and responses views and hooks in `src/features/trips`, the
  `src/services/trip-availability.ts` service, the
  `/api/trips/{tripId}/availability` route, the Firestore data, and the
  seeded availability in the emulators. They keep their tests and stories.

## Bringing it back

Remove the redirect from `next.config.ts` and restore the overview and drawer
links. The date poll is expected to rework the page around candidate date
ranges rather than the trip's fixed dates.
