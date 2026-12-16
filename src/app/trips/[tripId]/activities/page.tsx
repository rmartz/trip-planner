"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  ProposeActivityFormView,
  SCREEN_ACTIVITIES_COPY,
  useActivities,
  useProposeActivity,
  useSetActivityPin,
  useUpdateActivity,
} from "@/features/activities";
import { AppShell } from "@/features/nav";
import { useCastVote, usePolls } from "@/features/polls";
import { useTrip, useTripMembers } from "@/features/trips";
import { useAuth } from "@/hooks/use-auth";
import { useStops } from "@/hooks/use-stops";
import { findActivityPollOption } from "@/lib/polls/activity-poll";
import type {
  Activity,
  ActivityPin,
  ActivityProposalInput,
} from "@/lib/types/activity";
import type { InterestVote } from "@/lib/types/interest-vote";
import { ActivitiesTripPageView } from "./ActivitiesTripPageView";
import { ACTIVITIES_TRIP_PAGE_COPY } from "./ActivitiesTripPageView.copy";
import { buildActivityProposals } from "./build-activity-proposals";

const COPY = ACTIVITIES_TRIP_PAGE_COPY;

/**
 * What the proposal sheet holds: a new proposal, or a snapshot of the activity
 * being edited. Kept while the sheet closes so its content does not flip.
 */
type FormState = { mode: "propose" } | { mode: "edit"; activity: Activity };

export default function ActivitiesTripPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>({ mode: "propose" });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [proposedName, setProposedName] = useState<string>();
  const [failedVoteIds, setFailedVoteIds] = useState<string[]>([]);
  const [pendingPinIds, setPendingPinIds] = useState<string[]>([]);
  const [failedPinIds, setFailedPinIds] = useState<string[]>([]);

  const trip = useTrip(tripId);
  const stops = useStops(tripId);
  const activities = useActivities(tripId);
  const polls = usePolls(tripId);
  const members = useTripMembers(tripId);
  const proposeActivity = useProposeActivity(tripId);
  const updateActivity = useUpdateActivity(tripId);
  const castVote = useCastVote(tripId);
  const setActivityPin = useSetActivityPin(tripId);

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
  const editing = form.mode === "edit" ? form.activity : undefined;
  const saveMutation = form.mode === "edit" ? updateActivity : proposeActivity;

  const closeForm = () => {
    setIsFormOpen(false);
    proposeActivity.reset();
    updateActivity.reset();
  };

  const handleSubmit = (input: ActivityProposalInput) => {
    if (form.mode === "edit") {
      const { activityId, stopId } = form.activity;
      updateActivity.mutate(
        { activityId, input, stopId },
        { onSuccess: closeForm },
      );
    } else if (firstStopId !== undefined) {
      proposeActivity.mutate(
        { input, stopId: firstStopId },
        {
          onSuccess: () => {
            closeForm();
            setProposedName(input.name);
          },
        },
      );
    }
  };

  const handleVote = async (proposalId: string, vote: InterestVote) => {
    const target = findActivityPollOption(pollList, proposalId);
    if (target === undefined) return;
    const { optionId, pollId } = target;
    const withoutThis = (ids: string[]) =>
      ids.filter((id) => id !== proposalId);
    setFailedVoteIds(withoutThis);
    // mutateAsync settles per vote, so a later vote elsewhere cannot hide a
    // failed one.
    try {
      await castVote.mutateAsync({ optionId, pollId, vote });
      setFailedVoteIds(withoutThis);
    } catch {
      setFailedVoteIds((ids) => [...withoutThis(ids), proposalId]);
    }
  };

  const handlePinChange = async (activityId: string, pin: ActivityPin) => {
    const activity = activityList.find(
      (candidate) => candidate.activityId === activityId,
    );
    if (activity === undefined) return;
    const withoutThis = (ids: string[]) =>
      ids.filter((id) => id !== activityId);
    setFailedPinIds(withoutThis);
    setPendingPinIds((ids) => [...withoutThis(ids), activityId]);
    try {
      await setActivityPin.mutateAsync({
        activityId,
        pin,
        stopId: activity.stopId,
      });
    } catch {
      setFailedPinIds((ids) => [...withoutThis(ids), activityId]);
    } finally {
      setPendingPinIds(withoutThis);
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
          stops.isLoadingError ||
          activities.isLoadingError ||
          polls.isLoadingError ||
          members.isLoadingError
        }
        role={role}
        onVote={(proposalId, vote) => {
          void handleVote(proposalId, vote);
        }}
        failedVoteIds={failedVoteIds}
        onPinChange={(activityId, pin) => {
          void handlePinChange(activityId, pin);
        }}
        pendingPinIds={pendingPinIds}
        failedPinIds={failedPinIds}
        {...(proposedName !== undefined ? { proposedName } : {})}
        {...(firstStopId !== undefined
          ? {
              onPropose: () => {
                setForm({ mode: "propose" });
                setProposedName(undefined);
                setIsFormOpen(true);
              },
            }
          : {})}
        onEdit={(activityId) => {
          const activity = activityList.find(
            (candidate) => candidate.activityId === activityId,
          );
          if (activity === undefined) return;
          setProposedName(undefined);
          setForm({ mode: "edit", activity });
          setIsFormOpen(true);
        }}
      />
      <Sheet
        open={isFormOpen}
        onOpenChange={(open) => {
          // Closing mid-save would hide whether the save worked.
          if (!open && !saveMutation.isPending) closeForm();
        }}
      >
        <SheetContent
          side="bottom"
          showCloseButton={!saveMutation.isPending}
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
