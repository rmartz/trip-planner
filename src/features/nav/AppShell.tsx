"use client";

import { useAuthContext } from "@/components/auth/AuthProvider";
import { useUnreadCount } from "@/hooks/use-unread-count";
import { useTrips } from "@/features/trips";
import { AppHeader } from "./AppHeader";
import type { AppHeaderProps } from "./AppHeader";
import { useSignOut } from "./use-sign-out";

const RECENT_TRIPS_LIMIT = 5;

interface AppShellHomeProps {
  variant: "home";
  title: string;
  subtitle?: string;
}

interface AppShellDrilledProps {
  variant: "drilled";
  title: string;
  subtitle?: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}

type AppShellHeaderProps = AppShellHomeProps | AppShellDrilledProps;

export interface AppShellProps {
  children: React.ReactNode;
  header: AppShellHeaderProps;
}

export function AppShell({ children, header }: AppShellProps) {
  const { user } = useAuthContext();
  const unreadCount = useUnreadCount(user?.uid);
  const { data: trips = [] } = useTrips();
  const signOut = useSignOut();

  const now = new Date();
  const recentTrips = trips
    .filter((trip) => trip.endDate >= now)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
    .slice(0, RECENT_TRIPS_LIMIT);

  const headerProps: AppHeaderProps =
    header.variant === "home"
      ? {
          variant: "home",
          title: header.title,
          subtitle: header.subtitle,
          unreadCount,
          drawerProps: {
            scope: "user",
            userEmail: user?.email ?? "",
            recentTrips,
            isSigningOut: signOut.isPending,
            signOutFailed: signOut.isError,
            onSignOut: () => {
              signOut.mutate();
            },
          },
        }
      : header;

  return (
    <div className="flex min-h-full flex-col">
      <AppHeader {...headerProps} />
      <div className="flex-1">{children}</div>
    </div>
  );
}
