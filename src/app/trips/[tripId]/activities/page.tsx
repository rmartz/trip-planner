"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  ProposeActivityFormView,
  SCREEN_ACTIVITIES_COPY,
  useActivities,
  useProposeActivity,
  useUpdateActivity,
} from "@/features/activities";
import { AppShell } from "@/features/nav";
import { useCastVote, usePolls } from "@/features/polls";
import { useTrip, useTripMembers } from "@/features/trips";
import { useAuth } from "@/hooks/use-auth";
import { useStops } from "@/hooks/use-stops";
import { findActivityPollOption } from "@/lib/polls/activity-poll";
import type { ActivityProposalInput } from "@/lib/types/activity";
import { ActivitiesTripPageView } from "./ActivitiesTripPageView";
import { ACTIVITIES_TRIP_PAGE_COPY } from "./ActivitiesTripPageView.copy";
import { buildActivityProposals } from "./build-activity-proposals";

const COPY = ACTIVITIES_TRIP_PAGE_COPY;

/** Closed, proposing a new activity, or editing the activity with this id. */
type FormState =
  | { mode: "closed" }
  | { mode: "propose" }
  | { mode: "edit"; activityId: string };

export default function ActivitiesTripPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>({ mode: "closed" });

  const trip = useTrip(tripId);
  const stops = useStops(tripId);
  const activities = useActivities(tripId);
  const polls = usePolls(tripId);
  const members = useTripMembers(tripId);
  const proposeActivity = useProposeActivity(tripId);
  const updateActivity = useUpdateActivity(tripId);
  const castVote = useCastVote(tripId);

  const role = stops.data?.role ?? undefined;
  // MVP trips have a single destination: proposals go on the first stop.
  const firstStopId = stops.data?.stops[0]?.stopId;
  const activityList = activities.data ?? [];
  const pollList = polls.data ?? [];
  const proposals = buildActivityProposals({
    activities: activityList,
    polls: pollList,
    members: members.data ?? [],
    viewerUid: user?.uid,
    role,
  });
  const editing =
    form.mode === "edit"
      ? activityList.find((activity) => activity.activityId === form.activityId)
      : undefined;
  const saveMutation = form.mode === "edit" ? updateActivity : proposeActivity;

  const closeForm = () => {
    setForm({ mode: "closed" });
    proposeActivity.reset();
    updateActivity.reset();
  };

  const handleSubmit = (input: ActivityProposalInput) => {
    if (form.mode === "edit") {
      if (editing === undefined) {
        closeForm();
        return;
      }
      updateActivity.mutate(
        { activityId: editing.activityId, input, stopId: editing.stopId },
        { onSuccess: closeForm },
      );
    } else if (firstStopId !== undefined) {
      proposeActivity.mutate(
        { input, stopId: firstStopId },
        { onSuccess: closeForm },
      );
    }
  };

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: trip.data?.name ?? COPY.pageTitle,
        onBack: () => {
          router.push(`/trips/${tripId}`);
        },
      }}
    >
      {castVote.isError && (
        <p role="alert" className="px-4 pt-4 text-sm text-destructive">
          {COPY.voteErrorText}
        </p>
      )}
      <ActivitiesTripPageView
        proposals={proposals}
        isLoading={
          trip.isLoading ||
          stops.isLoading ||
          activities.isLoading ||
          polls.isLoading ||
          members.isLoading
        }
        isError={
          stops.isError ||
          activities.isError ||
          polls.isError ||
          members.isError
        }
        role={role}
        onVote={(proposalId, vote) => {
          const target = findActivityPollOption(pollList, proposalId);
          if (target === undefined) return;
          castVote.mutate({
            pollId: target.pollId,
            optionId: target.optionId,
            vote,
          });
        }}
        {...(firstStopId !== undefined
          ? {
              onPropose: () => {
                setForm({ mode: "propose" });
              },
            }
          : {})}
        onEdit={(activityId) => {
          setForm({ mode: "edit", activityId });
        }}
      />
      <Sheet
        open={form.mode !== "closed"}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[90vh] overflow-y-auto bg-background"
        >
          <SheetTitle className="sr-only">
            {editing !== undefined
              ? SCREEN_ACTIVITIES_COPY.editFormTitle
              : SCREEN_ACTIVITIES_COPY.proposalFormTitle}
          </SheetTitle>
          <ProposeActivityFormView
            key={editing?.activityId ?? "new"}
            {...(editing !== undefined ? { initialValues: editing } : {})}
            isSubmitting={saveMutation.isPending}
            {...(saveMutation.isError
              ? { submitError: SCREEN_ACTIVITIES_COPY.saveError }
              : {})}
            onSubmit={handleSubmit}
            onCancel={closeForm}
          />
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
