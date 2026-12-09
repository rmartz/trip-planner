"use client";

import { useAuthContext } from "@/components/auth/AuthProvider";
import { useUnreadCount } from "@/hooks/use-unread-count";
import { useTrips } from "@/features/trips";
import { AppHeader } from "./AppHeader";
import { useSignOut } from "./use-sign-out";

const UPCOMING_TRIPS_LIMIT = 5;

export interface AppShellHomeHeaderProps {
  title: string;
  subtitle?: string;
}

/**
 * The top-level header: live unread bell plus the user drawer. Kept apart from
 * AppShell so drilled pages don't subscribe to the unread count or fetch trips.
 */
export function AppShellHomeHeader({
  title,
  subtitle,
}: AppShellHomeHeaderProps) {
  const { user } = useAuthContext();
  const unreadCount = useUnreadCount(user?.uid);
  const { data: trips = [] } = useTrips();
  const signOut = useSignOut();

  const now = new Date();
  const upcomingTrips = trips
    .filter((trip) => trip.endDate >= now)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
    .slice(0, UPCOMING_TRIPS_LIMIT);

  return (
    <AppHeader
      variant="home"
      title={title}
      subtitle={subtitle}
      unreadCount={unreadCount}
      drawerProps={{
        scope: "user",
        userEmail: user?.email ?? "",
        recentTrips: upcomingTrips,
        isSigningOut: signOut.isPending,
        signOutFailed: signOut.isError,
        onSignOut: () => {
          signOut.mutate();
        },
      }}
    />
  );
}
