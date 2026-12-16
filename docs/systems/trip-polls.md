---
type: System
title: Trip Polls and Activity Votes
description: The trip-scoped poll primitive (Yes/Maybe/No today), how activity proposals are backed by one poll per stop, and how votes are cast, tallied and read.
resource: src/services/polls.ts
tags: [firestore, polls, activities, voting]
timestamp: 2026-12-15
---

# Trip Polls and Activity Votes

Members vote on trip decisions through a reusable poll. Activity proposals are
the first feature built on it (#680, #628). The full design, including Approval
and Ranked ballots, is in #627. Only the Yes/Maybe/No ballot exists today.

## Data model

| Path                                            | Contents                                                                                                  |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `trips/{tripId}/polls/{pollId}`                 | `title`, `ballotType` (`yes-maybe-no`), `status` (`open`/`closed`), `options[]`, `createdBy`, `createdAt` |
| `trips/{tripId}/polls/{pollId}/ballots/{uid}`   | `votes`: option id → `yes`/`maybe`/`no`, and `updatedAt`. One doc per voter; unvoted options are absent   |
| `trips/{tripId}/stops/{stopId}/activities/{id}` | the activity, plus `proposedBy` (uid) and `createdAt` on proposals made through the app                   |

Each option is `{ optionId, label, subject? }`. `subject` (`{ type: "activity", id }`)
links an option to the entity it stands for, so feature code can join the two
without relying on id conventions. Converters live in
[`src/lib/firebase/schema/poll.ts`](../../src/lib/firebase/schema/poll.ts)
(`pollToFirebase` / `firebaseToPoll`, `yesMaybeNoBallotToFirebase` /
`firebaseToYesMaybeNoBallot`).

## Activities on a poll

Each stop's activities share one poll with the deterministic id
`activities-{stopId}` (`activityPollId` in `src/lib/polls/activity-poll.ts`).
`createActivityProposal` creates the activity, adds its option and merges the
proposer's Yes vote into their ballot in one transaction, creating the poll on
the first proposal. Edits never touch ballots. The option id is the
activity id. `updateActivityProposal` upserts the option in the same
transaction as the edit: it relabels the option, or adds it (creating the poll
if needed) for an activity that predates its poll. Only the proposer or a
Planner may edit. Clients find an activity's option by its `subject` with
`findActivityPollOption`, also in `src/lib/polls/activity-poll.ts`.

Members propose with `POST /api/trips/{tripId}/stops/{stopId}/activities` and
edit with `PUT /api/trips/{tripId}/stops/{stopId}/activities/{activityId}`. An
edit replaces the proposal: optional fields it leaves out are removed.

## Votes and tallies

- `PUT /api/trips/{tripId}/polls/{pollId}/ballot` with
  `{ votes: { [optionId]: vote } }` merges into the caller's ballot, so voting
  on one activity keeps their other votes. Any account member can vote. Unknown
  options are rejected with a 400 and closed polls with a 409. The client
  (`useCastVote`) shows a vote at once but sends votes one at a time, so quick
  changes are saved in the order they were made.
- `GET /api/trips/{tripId}/polls` returns every poll with its tally and the
  caller's own votes. The tally (`tallyYesMaybeNo` in
  [`src/lib/polls/tally.ts`](../../src/lib/polls/tally.ts)) gives per-option
  counts, voter uids per answer, and a score (Yes = 2, Maybe = 1, No = 0).
  Votes for options that are no longer on the poll are ignored.
- Votes are visible by name (#627): the route returns voter uids to every
  member. The activities page shows the by-name breakdown to Planners only,
  which is a presentation choice, not access control.
- Ballots from anyone no longer in the trip's `members` are left out of the
  tally, so a removed member's votes stop counting without deleting their
  ballot.

## Pins

A Planner pins an activity with
`PUT /api/trips/{tripId}/stops/{stopId}/activities/{activityId}/pin`, body
`{ pinned: false }`, `{ pinned: true }` or `{ pinned: true, slot }`
(`ActivityPin` in `src/lib/types/activity.ts`). `setActivityPin` refuses
Guests with a 403. Pinning writes `pinned` and `pinnedSlot` on the activity; a
pin without a slot, or an unpin, deletes `pinnedSlot`. Proposal edits leave
pins alone. The activities page shows a pin tag to everyone and the pin menu
(`ActivityPinMenu`) to Planners. Pinned activities lead the schedule builder.

## Access

All reads and writes go through these API routes with the Admin SDK. Polls,
ballots and activities carry no `memberUids` and have no client read rule, so
`firestore.rules` denies all client access to them. Adding client reads would
mean adding `memberUids` to these documents **and** extending the
[memberUids fan-out](member-uids-fan-out.md) to cover them. Otherwise removed
members would keep access.
