---
type: System
title: Activity Pins and Schedule
description: How Planners pin activities (optionally to a time-of-day slot), and how pins feed the stop's schedule builder.
resource: src/services/activities.ts
tags: [firestore, activities, pins, schedule]
timestamp: 2026-12-15
---

# Activity Pins and Schedule

Planners mark activities that must be on the schedule regardless of the
group's votes (#681). Votes on activities are covered in
[Trip Polls and Activity Votes](trip-polls.md).

## Pins

A pin is the `ActivityPin` union in `src/lib/types/activity.ts`:
`{ pinned: false }`, `{ pinned: true }` or `{ pinned: true, slot }`, where
`slot` is a time-of-day slot (Early Morning to Late Evening).

- A Planner sets it with
  `PUT /api/trips/{tripId}/stops/{stopId}/activities/{activityId}/pin`, whose
  body is the whole pin. `setActivityPin` in `src/services/activities.ts`
  refuses anyone else with a 403.
- It is stored on the activity document as `pinned: true` and an optional
  `pinnedSlot`. A pin without a slot deletes `pinnedSlot`; an unpin deletes
  both. `firebaseToActivity` ignores a `pinnedSlot` without `pinned`.
- Proposal edits (`updateActivityProposal`) never change a pin, and the
  proposal routes reject `pinned` in their body.
- The activities page shows every viewer a pin tag on pinned activities, and
  Planners a pin menu (`ActivityPinMenu` in `src/features/activities`).

## Schedule builder

Pinned activities lead the stop's schedule builder
(`/trips/{tripId}/schedule/build`), ahead of the other proposals.
