"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tripMembersQueryOptions } from "@/features/trips";
import {
  lodgingInviteesQueryKey,
  lodgingInviteesQueryOptions,
} from "./use-lodging-invitees";
import { LodgingHostGuestPickerView } from "./LodgingHostGuestPickerView";
import { lodgingOverviewQueryKey } from "./use-lodging-overview";

export interface LodgingHostGuestPickerProps {
  stopId: string;
  tripId: string;
}

async function saveLodgingInvitees(
  tripId: string,
  stopId: string,
  invitedUids: string[],
): Promise<void> {
  const response = await fetch(
    `/api/trips/${tripId}/stops/${stopId}/lodging/invitees`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invitedUids }),
    },
  );

  if (!response.ok) {
    throw new Error(
      `Failed to save lodging invitees (${String(response.status)})`,
    );
  }
}

export function LodgingHostGuestPicker({
  stopId,
  tripId,
}: LodgingHostGuestPickerProps) {
  const queryClient = useQueryClient();
  // Unsaved edits to the selection; until the host toggles a guest, the
  // selection is whatever the server last reported.
  const [editedUids, setEditedUids] = useState<ReadonlySet<string>>();

  const membersQuery = useQuery(tripMembersQueryOptions(tripId));
  const inviteesQuery = useQuery(lodgingInviteesQueryOptions(tripId, stopId));

  const selectedUids: ReadonlySet<string> =
    editedUids ?? new Set(inviteesQuery.data?.invitedUids);

  const saveMutation = useMutation({
    mutationFn: (invitedUids: string[]) =>
      saveLodgingInvitees(tripId, stopId, invitedUids),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: lodgingInviteesQueryKey(tripId, stopId),
        }),
        queryClient.invalidateQueries({
          queryKey: ["lodging", tripId, stopId],
        }),
        queryClient.invalidateQueries({
          queryKey: lodgingOverviewQueryKey(tripId, stopId),
        }),
      ]);
      setEditedUids(undefined);
    },
  });

  const guests = useMemo(() => {
    if (membersQuery.data === undefined || inviteesQuery.data === undefined) {
      return [];
    }

    const candidateUids = new Set(inviteesQuery.data.candidateUids);

    return membersQuery.data
      .filter((member) => candidateUids.has(member.uid))
      .map((member) => ({
        displayName: member.displayName ?? member.uid,
        uid: member.uid,
      }));
  }, [inviteesQuery.data, membersQuery.data]);

  if (
    membersQuery.data === undefined ||
    inviteesQuery.data === undefined ||
    membersQuery.isError ||
    inviteesQuery.isError
  ) {
    return null;
  }

  return (
    <LodgingHostGuestPickerView
      guests={guests}
      isSubmitting={saveMutation.isPending}
      onSave={() => {
        saveMutation.mutate(Array.from(selectedUids));
      }}
      onToggleGuest={(uid) => {
        setEditedUids((currentEditedUids) => {
          const nextSelectedUids = new Set(currentEditedUids ?? selectedUids);

          if (nextSelectedUids.has(uid)) {
            nextSelectedUids.delete(uid);
          } else {
            nextSelectedUids.add(uid);
          }

          return nextSelectedUids;
        });
      }}
      saveFailed={saveMutation.isError}
      selectedUids={selectedUids}
    />
  );
}
