import { activityToFirebase } from "@/lib/firebase/schema/activity";
import {
  pollToFirebase,
  yesMaybeNoBallotToFirebase,
} from "@/lib/firebase/schema/poll";
import { ACTIVITY_POLL_TITLE, activityPollId } from "@/lib/polls/activity-poll";
import {
  type Activity,
  InterestVote,
  PollBallotType,
  PollStatus,
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types";
import {
  addDays,
  SEED_STOP_ID,
  SEED_TRIP_ID,
  type SeedDoc,
  tripPath,
} from "./sample-trip";
import { SEED_USERS } from "./seed-users";

type SeedActivity = Omit<Activity, "activityId" | "stopId" | "tripId"> & {
  id: string;
};

const ACTIVITIES: SeedActivity[] = [
  {
    id: "seed-act-pike-place",
    proposedBy: SEED_USERS.alex.uid,
    name: "Pike Place Market breakfast",
    estimatedDurationMinutes: 90,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.PreferredIn,
      slots: [TimeOfDaySlot.Morning],
    },
    costPerPerson: 20,
    transportationRequired: TransportationMode.Walking,
  },
  {
    id: "seed-act-space-needle",
    proposedBy: SEED_USERS.sam.uid,
    name: "Space Needle at sunset",
    description: "Timed tickets; book ahead.",
    estimatedDurationMinutes: 120,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.MustOccurIn,
      slots: [TimeOfDaySlot.Evening],
    },
    groupSize: { min: 2, max: 6 },
    costPerPerson: 39,
    pinned: true,
    pinnedSlot: TimeOfDaySlot.Evening,
  },
  {
    id: "seed-act-mopop",
    proposedBy: SEED_USERS.jordan.uid,
    name: "Museum of Pop Culture",
    estimatedDurationMinutes: 120,
    transportationRequired: TransportationMode.PublicTransit,
  },
  {
    id: "seed-act-discovery-park",
    proposedBy: SEED_USERS.morgan.uid,
    name: "Discovery Park loop hike",
    estimatedDurationMinutes: 240,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.PreferredIn,
      slots: [TimeOfDaySlot.EarlyMorning, TimeOfDaySlot.Morning],
    },
    transportationRequired: TransportationMode.Private,
  },
  {
    id: "seed-act-bainbridge",
    proposedBy: SEED_USERS.alex.uid,
    name: "Ferry to Bainbridge Island",
    estimatedDurationMinutes: 180,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.PreferredIn,
      slots: [TimeOfDaySlot.Afternoon],
    },
    groupSize: { max: 8 },
    costPerPerson: 45,
  },
];

/**
 * Votes on the stop's activity poll, keyed by voter. Sam (an account Planner)
 * has not voted, so the tallies show an unvoted member; Riley is a non-account
 * member and cannot vote.
 */
const BALLOTS: Record<string, Record<string, InterestVote>> = {
  [SEED_USERS.alex.uid]: {
    "seed-act-pike-place": InterestVote.Yes,
    "seed-act-space-needle": InterestVote.Yes,
    "seed-act-bainbridge": InterestVote.Maybe,
  },
  [SEED_USERS.jordan.uid]: {
    "seed-act-pike-place": InterestVote.Yes,
    "seed-act-mopop": InterestVote.Yes,
    "seed-act-discovery-park": InterestVote.No,
  },
  [SEED_USERS.morgan.uid]: {
    "seed-act-pike-place": InterestVote.Maybe,
    "seed-act-space-needle": InterestVote.No,
    "seed-act-discovery-park": InterestVote.Yes,
  },
  [SEED_USERS.taylor.uid]: {
    "seed-act-space-needle": InterestVote.Yes,
    "seed-act-mopop": InterestVote.Maybe,
  },
};

/**
 * The stop's activities, proposed a day apart, plus the Yes/Maybe/No poll that
 * createActivityProposal (src/services/activities.ts) keeps in step with them.
 */
export function activityDocs(now: Date): SeedDoc[] {
  const pollPath = `${tripPath}/polls/${activityPollId(SEED_STOP_ID)}`;
  return [
    ...ACTIVITIES.map(({ id, ...activity }, index) => ({
      path: `${tripPath}/stops/${SEED_STOP_ID}/activities/${id}`,
      data: {
        ...activityToFirebase(activity, SEED_TRIP_ID),
        createdAt: addDays(now, index - 10),
      },
    })),
    {
      path: pollPath,
      data: {
        ...pollToFirebase({
          title: ACTIVITY_POLL_TITLE,
          ballotType: PollBallotType.YesMaybeNo,
          status: PollStatus.Open,
          options: ACTIVITIES.map(({ id, name }) => ({
            optionId: id,
            label: name,
            subject: { type: "activity" as const, id },
          })),
          createdBy: SEED_USERS.alex.uid,
        }),
        createdAt: addDays(now, -10),
      },
    },
    ...Object.entries(BALLOTS).map(([uid, votes]) => ({
      path: `${pollPath}/ballots/${uid}`,
      data: {
        ...yesMaybeNoBallotToFirebase({ uid, votes }),
        updatedAt: addDays(now, -2),
      },
    })),
  ];
}
