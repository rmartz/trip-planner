"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { tripMembersQueryOptions } from "@/features/trips";
import type { TransportDirection } from "@/lib/types/transportation";
import { type SeatOfferDraft, toggleSeatOfferDraft } from "./seat-offer-draft";
import { TransportDriverGuestPickerView } from "./TransportDriverGuestPickerView";
import { TRANSPORT_DRIVER_GUEST_PICKER_COPY } from "./TransportDriverGuestPickerView.copy";
import { transportQueryKeys } from "./use-transport";
import { useTransportActions } from "./use-transport-actions";

interface SeatOfferCandidatesJson {
  candidateUids: string[];
  offeredToUids: string[];
}

export interface TransportDriverGuestPickerProps {
  direction: TransportDirection;
  tripId: string;
}

async function fetchSeatOfferCandidates(
  tripId: string,
  direction: TransportDirection,
): Promise<SeatOfferCandidatesJson> {
  const response = await fetch(
    `/api/trips/${tripId}/transport/${direction}/offers`,
  );
  if (!response.ok) {
    throw new Error(
      `Failed to fetch seat offer candidates (${String(response.status)})`,
    );
  }
  return (await response.json()) as SeatOfferCandidatesJson;
}

/** A driver's picker for whom to offer seats to in one direction. */
export function TransportDriverGuestPicker({
  direction,
  tripId,
}: TransportDriverGuestPickerProps) {
  const actions = useTransportActions(tripId);
  const queryClient = useQueryClient();
  // Unsaved edits; until the driver toggles someone, the selection is what
  // the server last reported.
  const [draft, setDraft] = useState<SeatOfferDraft>();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();

  const membersQuery = useQuery(tripMembersQueryOptions(tripId));
  const candidatesQuery = useQuery({
    queryKey: [...transportQueryKeys.offers(tripId), direction],
    queryFn: () => fetchSeatOfferCandidates(tripId, direction),
  });

  const selectedUids: ReadonlySet<string> =
    draft?.selected ?? new Set(candidatesQuery.data?.offeredToUids);

  const guests = useMemo(() => {
    const candidateUids = new Set(candidatesQuery.data?.candidateUids);
    return (membersQuery.data ?? [])
      .filter((member) => candidateUids.has(member.uid))
      .map((member) => ({
        displayName: member.displayName ?? member.uid,
        uid: member.uid,
      }));
  }, [candidatesQuery.data, membersQuery.data]);

  async function save() {
    setIsSaving(true);
    setSaveError(undefined);
    try {
      // Offer members still listed, and keep untouched offers from the base
      // even if they've dropped off the list. The server applies just this
      // picker's changes, so a decline since it loaded stays declined.
      const base = draft?.base ?? candidatesQuery.data?.offeredToUids ?? [];
      const listed = new Set(guests.map((guest) => guest.uid));
      await actions.setSeatOffers(
        direction,
        [...selectedUids].filter(
          (uid) => listed.has(uid) || base.includes(uid),
        ),
        base,
      );
      setDraft(undefined);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : String(error));
      // Start over from the refetched list rather than resaving edits made
      // against a list that has since changed.
      setDraft(undefined);
      await queryClient.invalidateQueries({
        queryKey: [...transportQueryKeys.offers(tripId), direction],
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (membersQuery.isError || candidatesQuery.isError) {
    return (
      <p role="alert" className="p-4 text-sm text-destructive">
        {TRANSPORT_DRIVER_GUEST_PICKER_COPY.loadFailed}
      </p>
    );
  }

  if (membersQuery.data === undefined || candidatesQuery.data === undefined) {
    return null;
  }

  return (
    <TransportDriverGuestPickerView
      guests={guests}
      isSubmitting={isSaving}
      onSave={() => {
        void save();
      }}
      onToggleGuest={(uid) => {
        setDraft((current) =>
          toggleSeatOfferDraft(
            current,
            candidatesQuery.data.offeredToUids,
            uid,
          ),
        );
      }}
      saveError={saveError}
      selectedUids={selectedUids}
    />
  );
}
