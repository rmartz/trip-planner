"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MembersPageView } from "./MembersPageView";
import { MEMBERS_PAGE_COPY } from "./MembersPageView.copy";
import type { TripMember } from "@/lib/types/trip";
import type { NonAccountMember } from "@/lib/types/non-account-member";
import { TripRole } from "@/lib/types/trip";
import type { MemberStay } from "@/lib/trips/stay";
import { toDateKey } from "@/lib/dates";
import { TripShell, useTrip } from "@/features/trips";
import { useAuth } from "@/hooks/use-auth";

interface MembersData {
  accountMembers: TripMember[];
  nonAccountMembers: NonAccountMember[];
}

async function fetchMembers(tripId: string): Promise<MembersData> {
  const res = await fetch(`/api/trips/${tripId}/members`);
  if (!res.ok) throw new Error("Failed to fetch members");
  return (await res.json()) as MembersData;
}

function useMembers(tripId: string) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["trip-members-detail", tripId],
    queryFn: () => fetchMembers(tripId),
  });

  return { data, isLoading, isError, load: refetch };
}

function useInviteToken(tripId: string) {
  const [inviteToken, setInviteToken] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/trips/${tripId}`);
        if (!res.ok) return;
        const json = (await res.json()) as { inviteToken?: string };
        setInviteToken(json.inviteToken ?? "");
      } catch {
        // ignore — token stays empty
      }
    }
    void load();
  }, [tripId]);

  const regenerate = useCallback(async () => {
    setIsRegenerating(true);
    try {
      const res = await fetch(`/api/trips/${tripId}/invite`, {
        method: "POST",
      });
      if (res.ok) {
        const json = (await res.json()) as { inviteToken: string };
        setInviteToken(json.inviteToken);
      }
    } finally {
      setIsRegenerating(false);
    }
  }, [tripId]);

  return { inviteToken, isRegenerating, regenerate };
}

export default function MembersPage() {
  const params = useParams<{ tripId: string }>();
  const tripId = params.tripId;
  const router = useRouter();
  const { user } = useAuth();

  const { data, isLoading, isError, load } = useMembers(tripId);
  const { data: trip } = useTrip(tripId);
  const { inviteToken, isRegenerating, regenerate } = useInviteToken(tripId);

  const currentUserRole =
    data?.accountMembers.find((m) => m.uid === user?.uid)?.role ??
    TripRole.Guest;

  const handlePromote = useCallback(
    async (targetUid: string) => {
      await fetch(`/api/trips/${tripId}/members/${targetUid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "promote" }),
      });
      await load();
    },
    [tripId, load],
  );

  const handleRemove = useCallback(
    async (targetUid: string) => {
      await fetch(`/api/trips/${tripId}/members/${targetUid}`, {
        method: "DELETE",
      });
      await load();
    },
    [tripId, load],
  );

  const handleAddNonAccountMember = useCallback(
    async (name: string) => {
      await fetch(`/api/trips/${tripId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      await load();
    },
    [tripId, load],
  );

  const handleSaveStay = useCallback(
    async (memberId: string, stay: MemberStay) => {
      const res = await fetch(`/api/trips/${tripId}/members/${memberId}/stay`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stay),
      });
      if (!res.ok) throw new Error("Failed to save dates");
      await load();
    },
    [tripId, load],
  );

  return (
    <TripShell
      tripId={tripId}
      pageTitle={MEMBERS_PAGE_COPY.title}
      onBack={() => {
        router.push(`/trips/${tripId}`);
      }}
    >
      <main className="mx-auto w-full max-w-lg px-4 py-6">
        <h1 className="mb-6 text-lg font-semibold">
          {MEMBERS_PAGE_COPY.title}
        </h1>
        <MembersPageView
          inviteToken={inviteToken}
          currentUserRole={currentUserRole}
          currentUserUid={user?.uid}
          stayRange={
            trip !== undefined
              ? {
                  startDate: toDateKey(trip.startDate),
                  endDate: toDateKey(trip.endDate),
                }
              : undefined
          }
          accountMembers={data?.accountMembers ?? []}
          nonAccountMembers={data?.nonAccountMembers ?? []}
          isLoading={isLoading}
          isError={isError}
          isRegeneratingInvite={isRegenerating}
          onPromote={(uid) => void handlePromote(uid)}
          onRemove={(uid) => void handleRemove(uid)}
          onAddNonAccountMember={(name) => void handleAddNonAccountMember(name)}
          onRegenInvite={() => void regenerate()}
          onSaveStay={handleSaveStay}
        />
      </main>
    </TripShell>
  );
}
