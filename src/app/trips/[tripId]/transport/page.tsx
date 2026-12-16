"use client";

import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/features/nav";
import {
  makeGuestDirectionSummaries,
  makePlannerDirectionSummaries,
  TransportDriverGuestPicker,
  useMemberTransport,
  useTransportActions,
  useTransportOverview,
} from "@/features/transport";
import { tripMembersQueryOptions, useTripStop } from "@/features/trips";
import {
  TRANSPORT_DIRECTIONS,
  TransportationStatus,
} from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { TRANSPORT_PAGE_COPY } from "./copy";
import { TransportPageView } from "./TransportPageView";

interface TransportPageProps {
  params: Promise<{ tripId: string }>;
}

export default function TransportPage({ params }: TransportPageProps) {
  const { tripId } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const { isError: stopsFailed, role } = useTripStop(tripId);
  const isPlanner = role === TripRole.Planner;
  const transportQuery = useMemberTransport(tripId);
  // Guests never request the Planner overview, so they get no 403.
  const overviewQuery = useTransportOverview(tripId, isPlanner);
  const membersQuery = useQuery(tripMembersQueryOptions(tripId));
  const actions = useTransportActions(tripId);
  const [actionError, setActionError] = useState<string>();

  const members = (membersQuery.data ?? []).map((member) => ({
    name: member.nonAccountName ?? member.displayName ?? member.uid,
    nonAccount: member.nonAccountName !== undefined,
    uid: member.uid,
  }));
  const namesByUid = new Map(
    members.map((member) => [member.uid, member.name]),
  );
  const entries = transportQuery.data?.entries ?? [];

  async function run(action: () => Promise<void>) {
    setActionError(undefined);
    try {
      await action();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: TRANSPORT_PAGE_COPY.pageTitle,
        onBack: () => {
          router.back();
        },
      }}
    >
      {stopsFailed ||
      transportQuery.isError ||
      (isPlanner && overviewQuery.isError) ? (
        <p role="alert" className="p-4 text-sm text-destructive">
          {TRANSPORT_PAGE_COPY.loadFailed}
        </p>
      ) : role === undefined ||
        transportQuery.isPending ||
        (isPlanner && overviewQuery.isPending) ? (
        <p className="p-4 text-sm text-muted-foreground">
          {TRANSPORT_PAGE_COPY.loading}
        </p>
      ) : (
        <TransportPageView
          actionError={actionError}
          directions={TRANSPORT_DIRECTIONS.map((direction) => {
            const entry = entries.find(
              (e) => e.uid === user?.uid && e.direction === direction,
            );
            return {
              direction,
              driverPicker:
                entry?.status === TransportationStatus.DrivingWithSeats ? (
                  <TransportDriverGuestPicker
                    direction={direction}
                    tripId={tripId}
                  />
                ) : undefined,
              entry,
              ridingWithName:
                entry?.ridingWithUid !== undefined
                  ? namesByUid.get(entry.ridingWithUid)
                  : undefined,
              spareSeatCount:
                entry !== undefined
                  ? transportQuery.data.seatsLeftByEntryId[entry.entryId]
                  : undefined,
            };
          })}
          guestDirections={makeGuestDirectionSummaries(
            transportQuery.data,
            user?.uid,
            namesByUid,
          )}
          onRespondToSeat={(direction, driverUid, accept) => {
            void run(() => actions.respondToSeat(direction, driverUid, accept));
          }}
          onSaveOwnStatus={async (direction, input) => {
            setActionError(undefined);
            await actions.saveOwnStatus(direction, input);
          }}
          onToggleMemberSortedOwn={(direction, memberId, sorted) => {
            void run(() =>
              actions.setMemberSortedOwn(direction, memberId, sorted),
            );
          }}
          plannerDirections={
            overviewQuery.data !== undefined
              ? makePlannerDirectionSummaries(overviewQuery.data, members)
              : undefined
          }
        />
      )}
    </AppShell>
  );
}
