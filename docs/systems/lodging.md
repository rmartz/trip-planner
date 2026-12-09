---
type: System
title: Lodging Status, Offers and Gap Count
description: How members set their own lodging status, how hosts offer spare beds and guests accept or decline, and how demand, supply and the trip's lodging gap count are computed.
resource: src/services/lodging-status.ts
tags: [lodging, trips, members, notifications]
timestamp: 2026-12-08
---

# Lodging Status, Offers and Gap Count

Lodging hangs off the trip's single stop
([Single-Destination Trips](single-destination-trips.md)). Each member has at
most one record at `trips/{tripId}/stops/{stopId}/lodging/{memberId}`.

| Status            | Meaning                                   | Set by                                              |
| ----------------- | ----------------------------------------- | --------------------------------------------------- |
| `NeedLodging`     | needs a bed                               | the member                                          |
| `SecuredPrivate`  | has their own place                       | the member (or a Planner, for a non-account member) |
| `SecuredCapacity` | has a place with `guestCount` spare beds  | the member                                          |
| `SharingWith`     | staying with the host in `sharingWithUid` | accepting a host's offer                            |
| no record         | hasn't replied                            |                                                     |

## Writes

All writes go through the API with the Admin SDK. Status and offer writes
recompute the trip's lodging `gapCount` afterwards; invitations don't change
it.

- `PUT /api/trips/{tripId}/stops/{stopId}/lodging` sets the requester's own
  status (`setOwnLodgingStatus`). Hosting needs a whole-number `guestCount`
  from 1 to 20, and can't be less than the guests already staying. A host who
  stops hosting sends their guests back to `NeedLodging`.
- `PUT …/lodging/invitees` lets a host invite members who need lodging (the
  host picker). Newly invited members get a `LodgingOffer` notification.
- `POST …/lodging/offers/{hostUid}` with `{ accept }` answers an invitation
  (`respondToLodgingOffer`). Accepting needs `NeedLodging` and a free bed.
  Declining removes the invitation and, if the member was staying with that
  host, returns them to `NeedLodging`.
- `PUT …/members/{memberId}/lodging-status` lets a Planner mark a non-account
  member as sorted (`SecuredPrivate`) or not (`NeedLodging`).

## Reads

- `GET …/lodging` returns the requester's record, plus the hosts who invited
  them while they need lodging, or the host they're staying with.
- `GET …/lodging/overview` (Planners) returns every record with
  `computeLodgingOverview` (`src/lib/trips/lodging.ts`) applied over all
  account and non-account members.

**Demand** counts members by status (`haveOwn` = `SecuredPrivate` +
`SecuredCapacity`, `noReply` = members without a record). **Supply** lists
each host's remaining spare beds (`guestCount` minus accepted guests). The
**gap count** is the members who need lodging beyond the total spare beds,
never negative. It is stored on the trip doc as `gapCount` and shown on the
trip overview.
