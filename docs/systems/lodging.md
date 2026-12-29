---
type: System
title: Lodging Status, Offers and Gap Count
description: How members set their own lodging status, how hosts offer beds and guests accept, decline or cancel a stay, and how demand, supply and the trip's lodging gap count are computed.
resource: src/services/lodging-status.ts
tags: [lodging, trips, members, notifications]
timestamp: 2026-12-16
---

# Lodging Status, Offers and Gap Count

Lodging hangs off the trip's single stop
([Single-Destination Trips](single-destination-trips.md)). Each member has at
most one record at `trips/{tripId}/stops/{stopId}/lodging/{memberId}`.

| Status            | Meaning                                   | Set by                                              |
| ----------------- | ----------------------------------------- | --------------------------------------------------- |
| `NeedLodging`     | needs a bed                               | the member                                          |
| `SecuredPrivate`  | has their own place                       | the member (or a Planner, for a non-account member) |
| `SecuredCapacity` | has a place with `guestCount` beds        | the member                                          |
| `SharingWith`     | staying with the host in `sharingWithUid` | accepting a host's offer                            |
| no record         | hasn't replied                            |                                                     |

## Writes

All writes go through the API with the Admin SDK. Status and offer writes
run in a Firestore transaction, then recompute the trip's lodging `gapCount`.
Accepting also touches the host's record, so two guests accepting at once
conflict on that document and can't both take the last bed; a guest also
can't accept a host who is stopping hosting. The recompute runs after the
transaction, and a failure there is logged, not returned, because the write
has already succeeded. So the stored count is eventually consistent: a rare
concurrent write or failed recompute leaves it behind until the next lodging
write. Invitations don't change it. Services raise `ValidationError` for refused
requests (400); other errors surface as 500.

- `PUT /api/trips/{tripId}/stops/{stopId}/lodging` sets the requester's own
  status (`setOwnLodgingStatus`). Hosting needs a whole-number `guestCount`
  from 1 to 20, and can't be less than the guests already staying. A host who
  stops hosting sends their guests back to `NeedLodging` and notifies them,
  and withdraws their pending invitations, telling those members too. An
  invitation is pending while the invitee is still a member and still needs a
  place (`needsPlace`, shared with the host picker). The status card asks
  the host to confirm first, naming both groups, whenever either is non-empty;
  until the pending list loads, it names every invitation (to a current
  member, once members load) rather than skip the warning. A guest who changes
  their own status has left their host, who is notified.
- `PUT …/lodging/invitees` lets a host invite account members who need
  lodging, Planners included (the host picker). Newly invited members get a
  `LodgingOffer` notification. A member who declined can be invited again.
- `POST …/lodging/offers/{hostUid}` with `{ accept }` answers an invitation
  (`respondToLodgingOffer`). Accepting needs `NeedLodging` and a free bed.
  Declining removes the invitation and, if the member was staying with that
  host, returns them to `NeedLodging`. The page calls that second case
  "Cancel my stay" (not "Decline") and asks the guest to confirm it first.
  A guest can always leave the host
  they're staying with, even after the host edited their invitation list.
  The host is notified of an accept, a decline or a guest leaving.
- `PUT …/members/{memberId}/lodging-status` lets a Planner mark a non-account
  member as sorted (`SecuredPrivate`). Un-marking deletes the record, so the
  member is back to "no reply" rather than `NeedLodging`: hosts can only invite
  account members, so a need nobody can fill would leave a gap that never
  closes. Transport does the same (`setMemberSortedOwnTransport`).

Answer and stop-hosting notifications reuse the `LodgingOffer` type (so they
link to the lodging page) with a title naming who acted
(`src/services/lodging-notifications.ts`). They are sent after the write
commits; a failed send is logged and never fails the write.

When a Planner removes a member (`removeGuest`), `removeMemberLodging`
(`src/services/lodging-membership.ts`) clears them out of lodging at every
stop in one transaction. It deletes their records, sends anyone staying with
them back to `NeedLodging`, and drops them from every host's `invitedUids`.
Then it recomputes `gapCount`, even when there was nothing to clear, so the
second pass repairs a gap the first failed to store. It runs alongside the
transport cleanup ([Transport There and Home](transport.md)): before the member
is removed, so a failure leaves the member in place for a retry, and once more
after, where a failure is logged rather than returned. Released guests aren't
notified yet (#804).

## Reads

- `GET …/lodging` returns the requester's record, plus the hosts who invited
  them while they need lodging, or the host they're staying with. Each
  inviting host, and a hosting requester's own record, carries a computed
  `freeBedCount` (beds not yet taken), so a full offer shows as full and a
  host sees how many beds are still spare; accepting still re-checks for a
  free bed. A hosting requester also gets the records of the guests staying
  with them, which their card lists as "Staying with you: …".

The UI says **spare** only for beds no guest has taken yet: a host's card
reads "Hosting · 4 beds · 2 spare", offers and the Planner's supply list
show spare beds, and the hosting form asks for the total beds.

- `GET …/lodging/overview` (Planners) returns every record with
  `computeLodgingOverview` (`src/lib/trips/lodging.ts`) applied over all
  account and non-account members.

**Demand** counts members by status (`haveOwn` = `SecuredPrivate` +
`SecuredCapacity`, `noReply` = members without a record). **Supply** lists
each host's remaining spare beds (`guestCount` minus accepted guests). The
**gap count** is the members who need lodging beyond the total spare beds,
never negative. It is stored on the trip doc as `gapCount` and shown on the
trip overview.
