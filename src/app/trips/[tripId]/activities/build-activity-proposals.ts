import { slotLabel } from "@/lib/activity-labels";
import type { Activity, ActivityPin } from "@/lib/types/activity";
import { findActivityPollOption } from "@/lib/polls/activity-poll";
import type { PollWithTally, YesMaybeNoVoters } from "@/lib/types/poll";
import { TripRole } from "@/lib/types/trip";
import type { TripMemberOption } from "@/features/trips";
import type {
  ActivityProposal,
  ActivityProposalVoterNames,
} from "./ActivitiesTripPageView";
import { ACTIVITIES_TRIP_PAGE_COPY } from "./ActivitiesTripPageView.copy";

const COPY = ACTIVITIES_TRIP_PAGE_COPY;

interface BuildActivityProposalsArgs {
  activities: Activity[];
  polls: PollWithTally[];
  members: TripMemberOption[];
  viewerUid: string | undefined;
  role: TripRole | undefined;
}

function activityPin(activity: Activity): ActivityPin {
  if (activity.pinned !== true) return { pinned: false };
  return activity.pinnedSlot !== undefined
    ? { pinned: true, slot: activity.pinnedSlot }
    : { pinned: true };
}

/** Joins activities, their poll tallies and member names into view rows. */
export function buildActivityProposals({
  activities,
  members,
  polls,
  role,
  viewerUid,
}: BuildActivityProposalsArgs): ActivityProposal[] {
  const names = new Map(
    members.map((member) => [member.uid, member.displayName]),
  );
  const nameOf = (uid: string) => names.get(uid) ?? COPY.unknownMemberName;
  const isPlanner = role === TripRole.Planner;

  return activities.map((activity) => {
    const pollOption = findActivityPollOption(polls, activity.activityId);
    const voters: YesMaybeNoVoters | undefined = pollOption?.tally?.voters;
    const voterNames: ActivityProposalVoterNames | undefined =
      isPlanner && voters !== undefined
        ? {
            yes: voters.yes.map(nameOf),
            maybe: voters.maybe.map(nameOf),
            no: voters.no.map(nameOf),
          }
        : undefined;
    const slots = activity.timeOfDaySlot?.slots ?? [];
    return {
      proposalId: activity.activityId,
      name: activity.name,
      ...(activity.description !== undefined
        ? { description: activity.description }
        : {}),
      proposerName:
        activity.proposedBy !== undefined
          ? nameOf(activity.proposedBy)
          : COPY.unknownMemberName,
      counts: pollOption?.tally?.counts ?? { yes: 0, maybe: 0, no: 0 },
      ...(slots.length > 0
        ? { timeHint: slots.map(slotLabel).join(", ") }
        : {}),
      userVote: pollOption?.viewerVote,
      pin: activityPin(activity),
      ...(voterNames !== undefined ? { voterNames } : {}),
      canEdit:
        isPlanner ||
        (viewerUid !== undefined && activity.proposedBy === viewerUid),
      voteUnavailable: pollOption === undefined,
    };
  });
}
