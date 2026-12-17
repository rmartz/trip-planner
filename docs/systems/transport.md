---
type: System
title: Transport There and Home
description: How trip-level transport works for the single-destination MVP — members' own status per direction, drivers' seat offers, claiming a seat, and the demand, supply and transport gap count.
resource: src/services/transport-status.ts
tags: [transport, trips, members, notifications]
timestamp: 2026-12-16
---

# Transport There and Home

MVP trips are single-destination ([single-destination trips](single-destination-trips.md)),
so transport attaches to the trip with a **direction**: `there` (getting to the
destination) or `home`. Each member has at most one entry per direction at
`trips/{tripId}/transportation/{uid}_{direction}`, with `uid` and `direction`
also stored on the doc (`transportationEntryId`, `firebaseToTransportationEntry`
in `src/lib/firebase/schema/transportation.ts`).

## Leg-keyed transport is gone

Transport used to hang off legs (`legId`). Leg-keyed reads and writes were
removed rather than kept alongside: the leg seat-offer route, the leg-based
gap recompute that leg writes triggered, and the
`backfill-transport-gap-count` script. The converter skips any old entry
without a direction, so stray leg-keyed docs are ignored. Legs themselves are
untouched, except that `getAffectedGuestsForLeg` still looks transport up by
`legId`, so leg-removal notices no longer find affected riders (legs aren't in
the MVP UI; tracked in #705).

## Statuses

| Status               | Meaning                              | Set by                                              |
| -------------------- | ------------------------------------ | --------------------------------------------------- |
| `NeedTransportation` | needs a ride                         | the member                                          |
| `Driving`            | driving, no spare seats              | the member                                          |
| `DrivingWithSeats`   | driving with `seatCount` (1–8) seats | the member                                          |
| `FlyingOrOther`      | making their own way                 | the member (or a Planner, for a non-account member) |
| `RidingWith`         | in the car of `ridingWithUid`        | claiming a seat offer                               |
| no entry             | hasn't replied                       |                                                     |

## Writes

All writes go through the API with the Admin SDK and recompute the trip's
`transportGapCount` afterwards (eventually consistent, as for lodging). Status
and seat writes run in a Firestore transaction, so two riders can't take the
same last seat and a rider can't claim a seat in a car that is being withdrawn.
Services raise `ValidationError` (400) and `NotFoundError` (404); anything else
surfaces as 500.

- `PUT /api/trips/{tripId}/transport/{direction}` sets the requester's own
  status (`setOwnTransportStatus`), with an optional route note. Offering seats
  needs a seat count no lower than the riders already in the car. A driver who
  stops offering seats sends their riders back to `NeedTransportation`.
- `GET|PUT …/transport/{direction}/offers` lets a driver offering seats see and
  choose which members get an offer: account members, Planners included, who
  need a ride in that direction. The picker sends the list it started from,
  and the server applies only the driver's additions and removals to the
  current list, so a member who declined meanwhile stays declined. Offers to
  members who stopped needing a ride stay on the driver's entry, hidden from the
  picker, and come back if that member needs a ride again. Newly
  offered members get a `TransportOffer` notification.
- `POST …/transport/{direction}/seats/{driverUid}` with `{ accept }` claims a
  seat (needs an offer, `NeedTransportation` and a free seat) or declines. A
  rider can always leave the car they ride in, even after the offer is
  withdrawn.
- `PUT …/transport/{direction}/members/{memberId}` with `{ sorted }` lets a
  Planner mark a non-account member as making their own way. Un-marking
  deletes the entry, so the member goes back to "no reply": seats can't be
  offered to non-account members, so "needs a ride" would be a gap nobody
  could close.

When a Planner removes a member (`removeGuest`), `removeMemberTransport`
(`src/services/transport-membership.ts`) clears them out of transport in one
transaction: it deletes their entries, sends anyone riding with them back to
`NeedTransportation`, and drops them from every driver's `offeredToUids`. It
then recomputes `transportGapCount`. This runs before the member is removed,
so a failure leaves the member in place and the removal can simply be retried.
With no entries left, the member no longer affects the gap. It runs once more
after the removal to clear what the member wrote in between. A write already in
flight can still land after that; closing that race is tracked in #800. The
removal has succeeded by the time that second pass runs, so a failure there is
logged rather than returned.

## Reads

- `GET /api/trips/{tripId}/transport` (any member) returns the requester's own
  entries plus the drivers who offered them a seat (while they need a ride) or
  whose car they ride in, with each driver's free seats (and, while the
  requester offers seats, their own free seats). A driver's
  `offeredToUids` is trimmed to the requester, so members don't see who else
  was offered a seat.
- `GET …/transport/summaries` (Planners only) returns both directions'
  summaries, every entry and the non-account member ids. The page requests it
  only for Planners, so guests never get a 403 and the trip overview reads the
  stored `transportGapCount` from the trip doc instead.

`computeTransportSummary` (`src/lib/trips/transport.ts`) counts, per direction
over all account and non-account members: **demand** (`needRide`, `driving`,
`haveOwn` = `FlyingOrOther`, `riding`, `noReply`), **supply** (each seat-offering
driver's seats, riders and offers), and the **gap** — members needing a ride
beyond the free seats, never negative. The trip's `transportGapCount` is the
sum of both directions' gaps. Demand ignores entries of people no longer on
the trip, but a driver's riders are counted with `countRiders` over every entry
for the direction. The seat claims in `transport-status.ts` and the free seats
from `getTransportForMember` count them the same way, so all three agree.

The gap counts every free seat, offered or not, matching lodging's
definition. A driver can't remove one rider: seats can't drop below the riders
in the car, so the only lever is to stop offering seats, which sends every
rider back to needing a ride.

## UI

`/trips/{tripId}/transport` shows a status card per direction
(`TransportStatusCardView`), the seat-offer picker under a direction while
offering seats, the Planner overview for Planners, and the seat offers a
member has (for guests always; for Planners once they have one).

"Spare" seats are offered seats no rider has claimed: a driver's card reads
"Driving · 3 seats · 2 spare", and an offer shows "2 spare seats". Leaving a
car asks for confirmation first (`LeaveSeatConfirmView`, with "Keep my seat"
as the safe choice), because leaving removes the driver's offer as a decline
does, so the rider needs a new offer to rejoin.
