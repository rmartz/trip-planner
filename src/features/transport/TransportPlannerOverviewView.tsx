"use client";

import type {
  TransportDemand,
  TransportDirection,
} from "@/lib/types/transportation";
import { TRANSPORT_PLANNER_OVERVIEW_COPY } from "./TransportPlannerOverviewView.copy";

const COPY = TRANSPORT_PLANNER_OVERVIEW_COPY;

export interface TransportPlannerDriver {
  driverName: string;
  offeredCount: number;
  routeName: string;
  seatCount: number;
  seatsLeft: number;
  uid: string;
}

export interface NonAccountMemberTransportSummary {
  memberId: string;
  name: string;
  sortedOwnTransport: boolean;
}

export interface TransportPlannerDirectionSummary {
  demand: TransportDemand;
  direction: TransportDirection;
  drivers: TransportPlannerDriver[];
  gapCount: number;
  nonAccountMembers: NonAccountMemberTransportSummary[];
}

export interface TransportPlannerOverviewViewProps {
  directions: TransportPlannerDirectionSummary[];
  onToggleMemberSortedOwn: (
    direction: TransportDirection,
    memberId: string,
    sorted: boolean,
  ) => void;
}

interface DirectionSectionProps {
  onToggleMemberSortedOwn: TransportPlannerOverviewViewProps["onToggleMemberSortedOwn"];
  summary: TransportPlannerDirectionSummary;
}

function DirectionSection({
  onToggleMemberSortedOwn,
  summary,
}: DirectionSectionProps) {
  const { demand, direction, drivers, gapCount, nonAccountMembers } = summary;
  return (
    <section
      data-testid="transport-direction-section"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">
          {COPY.directionHeadings[direction]}
        </h2>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            gapCount > 0
              ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
          }`}
        >
          {gapCount > 0 ? COPY.gapPill(gapCount) : COPY.okPill}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {COPY.demandCardTitle}
          </p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-xs">
            <dt>{COPY.demandNeedRide}</dt>
            <dd className="text-right font-medium">{demand.needRide}</dd>
            <dt>{COPY.demandRiding}</dt>
            <dd className="text-right font-medium">{demand.riding}</dd>
            <dt>{COPY.demandDriving}</dt>
            <dd className="text-right font-medium">{demand.driving}</dd>
            <dt>{COPY.demandHaveOwn}</dt>
            <dd className="text-right font-medium">{demand.haveOwn}</dd>
            <dt>{COPY.demandNoReply}</dt>
            <dd className="text-right font-medium">{demand.noReply}</dd>
          </dl>
        </div>

        <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {COPY.supplyCardTitle}
          </p>
          {drivers.length === 0 ? (
            <p className="text-xs text-zinc-500">{COPY.noDriversText}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {drivers.map((driver) => (
                <li
                  key={driver.uid}
                  className="flex flex-col font-mono text-xs"
                >
                  <span className="truncate">
                    {COPY.driverLine(driver.driverName, driver.routeName)}
                  </span>
                  <span className="text-zinc-400">
                    {COPY.seatsLeftLabel(driver.seatsLeft, driver.seatCount)} ·{" "}
                    {COPY.offeredLabel(driver.offeredCount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {nonAccountMembers.length > 0 && (
        <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {COPY.nonAccountMembersTitle}
          </p>
          <ul
            aria-label={COPY.sortedOwnTransportLabel}
            className="flex flex-col gap-1"
          >
            {nonAccountMembers.map((member) => (
              <li key={member.memberId}>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={member.sortedOwnTransport}
                    onChange={(event) => {
                      onToggleMemberSortedOwn(
                        direction,
                        member.memberId,
                        event.target.checked,
                      );
                    }}
                  />
                  {member.name}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function TransportPlannerOverviewView({
  directions,
  onToggleMemberSortedOwn,
}: TransportPlannerOverviewViewProps) {
  return (
    <div className="flex flex-col">
      <header className="border-b px-4 py-3">
        <h1 className="text-lg font-semibold">{COPY.heading}</h1>
        <p className="text-xs text-muted-foreground">{COPY.headingSubtext}</p>
      </header>
      <div
        data-testid="transport-directions-list"
        className="flex flex-col gap-6 p-4"
      >
        {directions.map((summary) => (
          <DirectionSection
            key={summary.direction}
            onToggleMemberSortedOwn={onToggleMemberSortedOwn}
            summary={summary}
          />
        ))}
      </div>
    </div>
  );
}
