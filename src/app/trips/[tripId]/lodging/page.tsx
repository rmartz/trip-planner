"use client";

import { use, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  LodgingHostGuestPicker,
  lodgingInviteesQueryOptions,
  makeGuestStopSummary,
  makePlannerStopSummary,
  stopLodgingQueryOptions,
  useLodgingActions,
  useLodgingOverview,
} from "@/features/lodging";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/features/nav";
import { tripMembersQueryOptions, useTripStop } from "@/features/trips";
import { LodgingStatus } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { LODGING_PAGE_COPY } from "./copy";
import { LodgingPageView } from "./LodgingPageView";

interface LodgingPageProps {
  params: Promise<{ tripId: string }>;
}

export default function LodgingPage({ params }: LodgingPageProps) {
  const { tripId } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const tripStop = useTripStop(tripId);
  const { role, stop } = tripStop;
  const stopId = stop?.stopId;
  const isPlanner = role === TripRole.Planner;
  const lodgingQuery = useQuery({
    ...stopLodgingQueryOptions(tripId, stopId ?? ""),
    enabled: stopId !== undefined,
  });
  const overviewQuery = useLodgingOverview(tripId, stopId, isPlanner);
  const membersQuery = useQuery(tripMembersQueryOptions(tripId));
  const actions = useLodgingActions(tripId);
  const [actionError, setActionError] = useState<string>();
  // Ignores a second click while a write is in flight, so a double-tap on
  // Accept can't send a duplicate that fails after the first succeeded.
  const actionPending = useRef(false);

  // The lodging queries wait for the stop, so they only count once it exists;
  // a failed or empty stop lookup shows the load error, not endless loading.
  const isLoading =
    tripStop.isPending ||
    (stop !== undefined &&
      (lodgingQuery.isPending || (isPlanner && overviewQuery.isPending)));
  const loadFailed =
    tripStop.isError ||
    lodgingQuery.isError ||
    (isPlanner && overviewQuery.isError);

  const records = lodgingQuery.data ?? [];
  const own = records.find((record) => record.uid === user?.uid);
  const inviteesQuery = useQuery({
    ...lodgingInviteesQueryOptions(tripId, stopId ?? ""),
    enabled:
      stopId !== undefined && own?.status === LodgingStatus.SecuredCapacity,
  });
  const members = (membersQuery.data ?? []).map((member) => ({
    name: member.nonAccountName ?? member.displayName ?? member.uid,
    nonAccount: member.nonAccountName !== undefined,
    uid: member.uid,
  }));
  const namesByUid = new Map(
    members.map((member) => [member.uid, member.name]),
  );
  const guestUids = records
    .filter((record) => record.sharingWithUid === user?.uid)
    .map((record) => record.uid);
  const guestNames = guestUids.map((uid) => namesByUid.get(uid) ?? uid);
  // The host's pending invitations, as the guest picker shows them, which the
  // stop-hosting warning names. Until that list loads (or if it fails), fall
  // back to every invitation (to a current member, once members have loaded),
  // so the warning is never skipped for lack of data.
  const pendingInviteUids = inviteesQuery.isSuccess
    ? inviteesQuery.data.invitedUids
    : (own?.invitedUids ?? []).filter(
        (uid) => !membersQuery.isSuccess || namesByUid.has(uid),
      );
  const invitedNames = pendingInviteUids
    .filter((uid) => !guestUids.includes(uid))
    .map((uid) => namesByUid.get(uid) ?? uid);

  async function run(action: (stopId: string) => Promise<void>) {
    if (stopId === undefined || actionPending.current) return;
    actionPending.current = true;
    setActionError(undefined);
    try {
      await action(stopId);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      actionPending.current = false;
    }
  }

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: LODGING_PAGE_COPY.pageTitle,
        onBack: () => {
          router.back();
        },
      }}
    >
      {isLoading ? (
        <p className="p-4 text-sm text-muted-foreground">
          {LODGING_PAGE_COPY.loading}
        </p>
      ) : stop === undefined || loadFailed ? (
        <p role="alert" className="p-4 text-sm text-destructive">
          {LODGING_PAGE_COPY.loadFailed}
        </p>
      ) : (
        <LodgingPageView
          actionError={actionError}
          currentStatus={own?.status}
          guestCount={own?.guestCount}
          guestNames={guestNames}
          guestSummary={makeGuestStopSummary(
            stop,
            records,
            user?.uid,
            namesByUid,
          )}
          hostPicker={
            own?.status === LodgingStatus.SecuredCapacity ? (
              <LodgingHostGuestPicker stopId={stop.stopId} tripId={tripId} />
            ) : undefined
          }
          invitedNames={invitedNames}
          onRespondToOffer={(hostUid, accept) => {
            void run((id) => actions.respondToOffer(id, hostUid, accept));
          }}
          onSaveOwnStatus={async (input) => {
            setActionError(undefined);
            await actions.saveOwnStatus(stop.stopId, input);
          }}
          onToggleMemberSortedOwn={(memberId, sorted) => {
            void run((id) => actions.setMemberSortedOwn(id, memberId, sorted));
          }}
          onToggleSortedOwn={(sorted) => {
            // Unticking would send a host's guests back to needing a place;
            // stopping hosting goes through the status card instead.
            if (!sorted && own?.status === LodgingStatus.SecuredCapacity) {
              setActionError(LODGING_PAGE_COPY.stopHostingViaCard);
              return;
            }
            void run((id) =>
              actions.saveOwnStatus(id, {
                status: sorted
                  ? LodgingStatus.SecuredPrivate
                  : LodgingStatus.NeedLodging,
              }),
            );
          }}
          plannerSummary={
            overviewQuery.data !== undefined
              ? makePlannerStopSummary(stop, overviewQuery.data, members)
              : undefined
          }
          sharingWithName={
            own?.sharingWithUid !== undefined
              ? namesByUid.get(own.sharingWithUid)
              : undefined
          }
          spareBedCount={own?.freeBedCount}
          stop={stop}
        />
      )}
    </AppShell>
  );
}
