import { expenseToFirebase } from "@/lib/firebase/schema/expense";
import { toDateKey } from "@/lib/dates";
import { lodgingToFirebase } from "@/lib/firebase/schema/lodging";
import { notificationToFirebase } from "@/lib/firebase/schema/notification";
import { tripAvailabilityToFirebase } from "@/lib/firebase/schema/trip-availability";
import {
  ExpenseCategory,
  ExpenseLinkedEntityType,
  ExpenseSplitMethod,
  LodgingStatus,
  NotificationType,
} from "@/lib/types";
import {
  addDays,
  SEED_MEMBER_UIDS,
  SEED_STOP_ID,
  SEED_TRIP_ID,
  SEED_TRIP_NIGHTS,
  type SeedDoc,
  tripPath,
} from "./sample-trip";
import { activityDocs } from "./sample-activities";
import { transportDocs } from "./sample-transport";
import { SEED_USERS } from "./seed-users";

const { alex, jordan, morgan, sam, taylor } = SEED_USERS;

function lodgingDocs(now: Date): SeedDoc[] {
  const records = [
    {
      uid: alex.uid,
      status: LodgingStatus.SecuredCapacity,
      guestCount: 4,
      invitedUids: [jordan.uid, taylor.uid],
    },
    {
      uid: sam.uid,
      status: LodgingStatus.SecuredPrivate,
    },
    {
      uid: jordan.uid,
      status: LodgingStatus.NeedLodging,
    },
    {
      // Not yet invited, so a new host has someone to invite.
      uid: morgan.uid,
      status: LodgingStatus.NeedLodging,
    },
    {
      uid: taylor.uid,
      status: LodgingStatus.SharingWith,
      sharingWithUid: alex.uid,
    },
  ];
  return records.map((record) => ({
    path: `${tripPath}/stops/${SEED_STOP_ID}/lodging/${record.uid}`,
    data: lodgingToFirebase({
      ...record,
      stopId: SEED_STOP_ID,
      updatedAt: addDays(now, -2),
    }),
  }));
}

function expenseDocs(now: Date): SeedDoc[] {
  const expenses = [
    {
      id: "seed-exp-airbnb",
      name: "Seattle Airbnb",
      amount: 640,
      category: ExpenseCategory.Lodging,
      payerUid: alex.uid,
      participantUids: [alex.uid, jordan.uid, taylor.uid],
      splitMethod: ExpenseSplitMethod.Even,
      linkedEntity: {
        type: ExpenseLinkedEntityType.Stop,
        entityId: SEED_STOP_ID,
        label: "Seattle",
      },
    },
    {
      id: "seed-exp-rideshare",
      name: "Airport rideshare",
      amount: 72.5,
      category: ExpenseCategory.Transport,
      payerUid: alex.uid,
      participantUids: [alex.uid, jordan.uid, taylor.uid],
      splitMethod: ExpenseSplitMethod.Even,
    },
    {
      id: "seed-exp-dinner",
      name: "Welcome dinner",
      amount: 186.4,
      category: ExpenseCategory.Food,
      payerUid: sam.uid,
      participantUids: SEED_MEMBER_UIDS,
      splitMethod: ExpenseSplitMethod.Even,
    },
    {
      id: "seed-exp-tickets",
      name: "Space Needle tickets",
      amount: 117,
      category: ExpenseCategory.Activity,
      payerUid: taylor.uid,
      participantUids: [jordan.uid, morgan.uid, taylor.uid],
      splitMethod: ExpenseSplitMethod.Custom,
      participantAmounts: {
        [jordan.uid]: 39,
        [morgan.uid]: 39,
        [taylor.uid]: 39,
      },
    },
  ];
  return expenses.map(({ id, ...expense }, index) => ({
    path: `${tripPath}/expenses/${id}`,
    // createdAt is written beside the converter fields, as addExpense does.
    data: {
      ...expenseToFirebase({ currency: "USD", ...expense }),
      createdAt: addDays(now, index - 5),
    },
  }));
}

function availabilityDocs(tripStart: Date): SeedDoc[] {
  const isoDay = (offset: number) => toDateKey(addDays(tripStart, offset));
  const days = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => isoDay(from + i));
  return [
    { uid: alex.uid, dates: days(0, SEED_TRIP_NIGHTS) },
    { uid: sam.uid, dates: days(0, SEED_TRIP_NIGHTS) },
    { uid: jordan.uid, dates: days(0, 3) },
  ].map(({ uid, dates }) => ({
    path: `${tripPath}/availability/${uid}`,
    data: tripAvailabilityToFirebase(dates),
  }));
}

function notificationDocs(now: Date): SeedDoc[] {
  return [
    {
      uid: jordan.uid,
      type: NotificationType.SchedulePublished,
      title: "Sam Chen published the Seattle schedule",
      read: false,
    },
    {
      uid: jordan.uid,
      type: NotificationType.LodgingOffer,
      title: "Alex Rivera invited you to share lodging in Seattle",
      read: false,
    },
    {
      uid: morgan.uid,
      type: NotificationType.TripInvite,
      title: "You joined Seattle Group Trip",
      read: true,
    },
  ].map((notification, index) => ({
    path: `users/${notification.uid}/notifications/seed-notif-${String(index)}`,
    data: notificationToFirebase({
      ...notification,
      createdAt: addDays(now, -index),
      tripId: SEED_TRIP_ID,
      triggerType: notification.type,
    }),
  }));
}

/** Lodging, transport, activities, expenses, availability and notifications for the seeded trip. */
export function buildPlanDocs(now: Date, tripStart: Date): SeedDoc[] {
  return [
    ...lodgingDocs(now),
    ...transportDocs(now),
    ...activityDocs(now),
    ...expenseDocs(now),
    ...availabilityDocs(tripStart),
    ...notificationDocs(now),
  ];
}
