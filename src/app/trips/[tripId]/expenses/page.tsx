"use client";

import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/features/nav";
import { useTrip, useTripMembers, useTripStop } from "@/features/trips";
import { useExpenses } from "@/hooks/use-expenses";
import { ExpenseLinkedEntityType } from "@/lib/types/expense";
import {
  type ExpenseListItem,
  type ExpensePreFillOption,
  ExpensePreFillType,
  ExpensesListPageView,
} from "./ExpensesListPageView";
import { EXPENSES_LIST_PAGE_COPY } from "./ExpensesListPageView.copy";

export default function ExpensesPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;

  const {
    data: trip,
    isLoading: tripLoading,
    isError: tripError,
  } = useTrip(tripId);
  const {
    data: expenses,
    isLoading: expensesLoading,
    isError: expensesError,
  } = useExpenses(tripId);
  const { data: members } = useTripMembers(tripId);
  const { stop } = useTripStop(tripId);

  const memberNameById = new Map(
    members?.map((m) => [m.uid, m.displayName ?? m.uid]) ?? [],
  );

  const isLoading = tripLoading || expensesLoading;
  const isError = tripError || expensesError;

  const expenseItems: ExpenseListItem[] = (expenses ?? []).map((expense) => ({
    amountCents: Math.round(expense.amount * 100),
    category: expense.category,
    currency: expense.currency,
    expenseId: expense.expenseId,
    linkedEntityLabel: expense.linkedEntity?.label,
    payerName: memberNameById.get(expense.payerUid) ?? expense.payerUid,
    title: expense.name,
  }));

  // ActivityRsvp and LodgingUnit shortcuts are omitted here because activity
  // and lodging records each carry their own IDs (activityId, lodgingId) that
  // are distinct from the stop they belong to. Using stop.stopId as the entity
  // ID would produce a type/ID mismatch in persisted expenses. These options
  // will be wired once the activity and lodging hooks expose their entity IDs
  // directly.
  //
  // MVP trips are single-destination (#684), so "everyone at this stop" is
  // everyone on the trip, account and non-account members alike.
  const preFillOptions: ExpensePreFillOption[] =
    stop !== undefined && members !== undefined && members.length > 0
      ? [
          {
            entityId: stop.stopId,
            label: EXPENSES_LIST_PAGE_COPY.preFillAllMembersLabel,
            participantMemberIds: members.map((member) => member.uid),
            type: ExpensePreFillType.AllMembers,
          },
        ]
      : [];

  function toLinkedEntityType(
    type: ExpensePreFillType,
  ): ExpenseLinkedEntityType {
    switch (type) {
      case ExpensePreFillType.AllMembers:
        return ExpenseLinkedEntityType.Stop;
      case ExpensePreFillType.ActivityRsvp:
      case ExpensePreFillType.LodgingUnit:
        // Not yet wired — real entity IDs are not exposed by the stop record.
        // Update this function when #57 lands.
        throw new Error(
          `${type} is not yet mapped to an ExpenseLinkedEntityType. See #57`,
        );
      default: {
        const _exhaustive: never = type;
        throw new Error(`Unhandled ExpensePreFillType: ${String(_exhaustive)}`);
      }
    }
  }

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: trip?.name ?? EXPENSES_LIST_PAGE_COPY.pageTitle,
        onBack: () => {
          router.push(`/trips/${tripId}`);
        },
      }}
    >
      <ExpensesListPageView
        expenses={expenseItems}
        isLoading={isLoading}
        isError={isError}
        preFillOptions={preFillOptions}
        onAddExpenseWithPrefill={(option: ExpensePreFillOption) => {
          const preFillSearchParams = new URLSearchParams({
            linkedEntityId: option.entityId,
            linkedEntityLabel: option.label,
            linkedEntityType: toLinkedEntityType(option.type),
            participantMemberIds: option.participantMemberIds.join(","),
          });
          router.push(
            `/trips/${tripId}/expenses/new?${preFillSearchParams.toString()}`,
          );
        }}
        onAddExpense={() => {
          router.push(`/trips/${tripId}/expenses/new`);
        }}
      />
    </AppShell>
  );
}
