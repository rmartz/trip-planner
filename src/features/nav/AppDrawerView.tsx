"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Trip } from "@/lib/types/trip";
import { PhasePill } from "@/features/trips";
import { getTripPhase } from "@/lib/trips/phase";
import { APP_DRAWER_COPY } from "./AppDrawer.copy";

interface NavItemProps {
  label: string;
  href: string;
  onNavigate?: () => void;
}

function NavItem({ label, href, onNavigate }: NavItemProps) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="block rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
    >
      {label}
    </Link>
  );
}

interface SectionHeadingProps {
  children: React.ReactNode;
}

function SectionHeading({ children }: SectionHeadingProps) {
  return (
    <p className="px-3 pt-4 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </p>
  );
}

interface AppDrawerSignOutProps {
  userEmail: string;
  onSignOut: () => void;
  /** Called when a nav link is chosen, so the host can close the drawer. */
  onNavigate?: () => void;
  isSigningOut?: boolean;
  signOutFailed?: boolean;
}

interface AppDrawerUserScopeProps extends AppDrawerSignOutProps {
  recentTrips: Trip[];
}

interface AppDrawerTripScopeProps extends AppDrawerSignOutProps {
  activeTrip: Trip;
  otherTrips: Trip[];
}

export type AppDrawerViewProps =
  | ({ scope: "user" } & AppDrawerUserScopeProps)
  | ({ scope: "trip" } & AppDrawerTripScopeProps);

export function AppDrawerView(props: AppDrawerViewProps) {
  const isSigningOut = props.isSigningOut ?? false;
  const signOutFailed = props.signOutFailed ?? false;

  return (
    <nav className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-border p-4">
        <p className="text-sm font-semibold">{APP_DRAWER_COPY.appName}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {props.userEmail}
        </p>
      </div>

      {props.scope === "trip" && (
        <div className="flex items-start justify-between gap-2 border-b border-border px-3 py-3">
          <p className="text-sm font-semibold">{props.activeTrip.name}</p>
          <PhasePill phase={getTripPhase(props.activeTrip)} />
        </div>
      )}

      <div className="flex-1">
        {props.scope === "user" ? (
          <>
            <SectionHeading>
              {APP_DRAWER_COPY.userSectionHeading}
            </SectionHeading>
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navHome}
              href="/"
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navTrips}
              href="/trips"
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navDestinations}
              href="/destinations"
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navCalendar}
              href="/calendar"
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navNotifications}
              href="/notifications"
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navSettings}
              href="/settings"
            />

            {props.recentTrips.length > 0 && (
              <>
                <SectionHeading>
                  {APP_DRAWER_COPY.upcomingTripsSectionHeading}
                </SectionHeading>
                {props.recentTrips.map((trip) => (
                  <NavItem
                    onNavigate={props.onNavigate}
                    key={trip.tripId}
                    label={trip.name}
                    href={`/trips/${trip.tripId}`}
                  />
                ))}
              </>
            )}
          </>
        ) : (
          <>
            <SectionHeading>
              {APP_DRAWER_COPY.tripSectionHeading}
            </SectionHeading>
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navTripOverview}
              href={`/trips/${props.activeTrip.tripId}`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navMembers}
              href={`/trips/${props.activeTrip.tripId}/members`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navPlanStructure}
              href={`/trips/${props.activeTrip.tripId}/structure`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navCandidatePlaces}
              href={`/trips/${props.activeTrip.tripId}/places`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navAvailability}
              href={`/trips/${props.activeTrip.tripId}/availability`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navLodging}
              href={`/trips/${props.activeTrip.tripId}/lodging`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navTransportation}
              href={`/trips/${props.activeTrip.tripId}/transportation`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navActivities}
              href={`/trips/${props.activeTrip.tripId}/activities`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navExpenses}
              href={`/trips/${props.activeTrip.tripId}/expenses`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navBalances}
              href={`/trips/${props.activeTrip.tripId}/balances`}
            />
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.navArchive}
              href={`/trips/${props.activeTrip.tripId}/archive`}
            />

            <SectionHeading>
              {APP_DRAWER_COPY.switchSectionHeading}
            </SectionHeading>
            <NavItem
              onNavigate={props.onNavigate}
              label={APP_DRAWER_COPY.allTrips}
              href="/trips"
            />
            {props.otherTrips.map((trip) => (
              <NavItem
                onNavigate={props.onNavigate}
                key={trip.tripId}
                label={trip.name}
                href={`/trips/${trip.tripId}`}
              />
            ))}
          </>
        )}
      </div>

      <div className="border-t border-border p-4">
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-start"
          disabled={isSigningOut}
          onClick={props.onSignOut}
        >
          {isSigningOut ? APP_DRAWER_COPY.signingOut : APP_DRAWER_COPY.signOut}
        </Button>
        {signOutFailed && (
          <p role="alert" className="mt-2 px-3 text-xs text-red-500">
            {APP_DRAWER_COPY.signOutError}
          </p>
        )}
      </div>
    </nav>
  );
}
