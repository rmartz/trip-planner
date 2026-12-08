import { activityToFirebase } from "@/lib/firebase/schema/activity";
import {
  type Activity,
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types";
import {
  SEED_STOP_ID,
  SEED_TRIP_ID,
  type SeedDoc,
  tripPath,
} from "./sample-trip";

type SeedActivity = Omit<Activity, "activityId" | "stopId" | "tripId"> & {
  id: string;
};

const ACTIVITIES: SeedActivity[] = [
  {
    id: "seed-act-pike-place",
    name: "Pike Place Market breakfast",
    estimatedDurationMinutes: 90,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.PreferredIn,
      slots: [TimeOfDaySlot.Morning],
    },
    costPerPerson: 20,
    transportationRequired: TransportationMode.Walking,
  },
  {
    id: "seed-act-space-needle",
    name: "Space Needle at sunset",
    description: "Timed tickets; book ahead.",
    estimatedDurationMinutes: 120,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.MustOccurIn,
      slots: [TimeOfDaySlot.Evening],
    },
    groupSize: { min: 2, max: 6 },
    costPerPerson: 39,
    pinned: true,
    pinnedSlot: TimeOfDaySlot.Evening,
  },
  {
    id: "seed-act-mopop",
    name: "Museum of Pop Culture",
    estimatedDurationMinutes: 120,
    transportationRequired: TransportationMode.PublicTransit,
  },
  {
    id: "seed-act-discovery-park",
    name: "Discovery Park loop hike",
    estimatedDurationMinutes: 240,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.PreferredIn,
      slots: [TimeOfDaySlot.EarlyMorning, TimeOfDaySlot.Morning],
    },
    transportationRequired: TransportationMode.Private,
  },
  {
    id: "seed-act-bainbridge",
    name: "Ferry to Bainbridge Island",
    estimatedDurationMinutes: 180,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.PreferredIn,
      slots: [TimeOfDaySlot.Afternoon],
    },
    groupSize: { max: 8 },
    costPerPerson: 45,
  },
];

export function activityDocs(): SeedDoc[] {
  return ACTIVITIES.map(({ id, ...activity }) => ({
    path: `${tripPath}/stops/${SEED_STOP_ID}/activities/${id}`,
    data: activityToFirebase(activity, SEED_TRIP_ID),
  }));
}
