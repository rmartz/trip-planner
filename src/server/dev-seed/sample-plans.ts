import { expenseToFirebase } from "@/lib/firebase/schema/expense";
import { lodgingToFirebase } from "@/lib/firebase/schema/lodging";
import { notificationToFirebase } from "@/lib/firebase/schema/notification";
import { transportationEntryToFirebase } from "@/lib/firebase/schema/transportation";
import { tripAvailabilityToFirebase } from "@/lib/firebase/schema/trip-availability";
import {
  ExpenseCategory,
  ExpenseLinkedEntityType,
  ExpenseSplitMethod,
  LodgingStatus,
  NotificationType,
  TransportationStatus,
} from "@/lib/types";
import {
  addDays,
  SEED_LEG_IDS,
  SEED_MEMBER_UIDS,
  SEED_STOP_IDS,
  SEED_TRIP_ID,
  type SeedDoc,
  tripPath,
} from "./sample-trip";
import { activityDocs } from "./sample-activities";
import { SEED_USERS } from "./seed-users";

const { alex, jordan, morgan, sam, taylor } = SEED_USERS;

function lodgingDocs(now: Date): SeedDoc[] {
  const records = [
    {
      stopId: SEED_STOP_IDS.seattle,
      uid: alex.uid,
      status: LodgingStatus.SecuredCapacity,
      guestCount: 4,
      invitedUids: [jordan.uid, taylor.uid],
    },
    {
      stopId: SEED_STOP_IDS.seattle,
      uid: sam.uid,
      status: LodgingStatus.SecuredPrivate,
    },
    {
      stopId: SEED_STOP_IDS.seattle,
      uid: jordan.uid,
      status: LodgingStatus.NeedLodging,
    },
    {
      stopId: SEED_STOP_IDS.seattle,
      uid: taylor.uid,
      status: LodgingStatus.SharingWith,
      sharingWithUid: alex.uid,
    },
    {
      stopId: SEED_STOP_IDS.portland,
      uid: alex.uid,
      status: LodgingStatus.SecuredPrivate,
    },
    {
      stopId: SEED_STOP_IDS.portland,
      uid: sam.uid,
      status: LodgingStatus.NeedLodging,
    },
  ];
  return records.map((record) => ({
    path: `${tripPath}/stops/${record.stopId}/lodging/${record.uid}`,
    data: lodgingToFirebase({ ...record, updatedAt: addDays(now, -2) }),
  }));
}

function transportationDocs(): SeedDoc[] {
  const entries = [
    {
      legId: SEED_LEG_IDS.seattleToPortland,
      uid: alex.uid,
      status: TransportationStatus.DrivingWithSeats,
      seatCount: 3,
      offeredToUids: [jordan.uid],
    },
    {
      legId: SEED_LEG_IDS.seattleToPortland,
      uid: jordan.uid,
      status: TransportationStatus.NeedTransportation,
    },
    {
      legId: SEED_LEG_IDS.seattleToPortland,
      uid: taylor.uid,
      status: TransportationStatus.RidingWith,
      ridingWithUid: alex.uid,
    },
    {
      legId: SEED_LEG_IDS.seattleToPortland,
      uid: sam.uid,
      status: TransportationStatus.Driving,
    },
    {
      legId: SEED_LEG_IDS.portlandToSanFrancisco,
      uid: sam.uid,
      status: TransportationStatus.FlyingOrOther,
    },
    {
      legId: SEED_LEG_IDS.portlandToSanFrancisco,
      uid: morgan.uid,
      status: TransportationStatus.NeedTransportation,
    },
  ];
  return entries.map(({ legId, uid, ...entry }) => ({
    path: `${tripPath}/transportation/seed-transport-${legId}-${uid}`,
    // Stored alongside the converter fields, as getTransportationEntriesForTrip reads them.
    data: {
      legId,
      uid,
      ...transportationEntryToFirebase({ routeName: "I-5", ...entry }),
    },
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
        entityId: SEED_STOP_IDS.seattle,
        label: "Seattle",
      },
    },
    {
      id: "seed-exp-gas",
      name: "Gas to Portland",
      amount: 72.5,
      category: ExpenseCategory.Transport,
      payerUid: alex.uid,
      participantUids: [alex.uid, jordan.uid, taylor.uid],
      splitMethod: ExpenseSplitMethod.Riders,
      linkedEntity: {
        type: ExpenseLinkedEntityType.Leg,
        entityId: SEED_LEG_IDS.seattleToPortland,
        label: "Seattle → Portland",
      },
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
  const isoDay = (offset: number) =>
    addDays(tripStart, offset).toISOString().slice(0, 10);
  const days = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => isoDay(from + i));
  return [
    { uid: alex.uid, dates: days(0, 9) },
    { uid: sam.uid, dates: days(0, 9) },
    { uid: jordan.uid, dates: days(0, 6) },
  ].map(({ uid, dates }) => ({
    path: `${tripPath}/availability/${uid}`,
    data: tripAvailabilityToFirebase(dates),
  }));
}

function notificationDocs(now: Date): SeedDoc[] {
  return [
    {
      uid: jordan.uid,
      type: NotificationType.TransportOffer,
      title: "Alex Rivera offered you a seat to Portland",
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
      title: "You joined Pacific Coast Road Trip",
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
    ...transportationDocs(),
    ...activityDocs(),
    ...expenseDocs(now),
    ...availabilityDocs(tripStart),
    ...notificationDocs(now),
  ];
}
