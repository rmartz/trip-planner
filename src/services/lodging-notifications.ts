import { resolveDisplayNames } from "./members";
import { writeNotificationsForLodgingUpdate } from "./notify-offer";

export const LODGING_NOTIFICATION_TITLES = {
  accepted: (guest: string, stop: string) =>
    `${guest} accepted your offer to stay with you in ${stop}`,
  declined: (guest: string, stop: string) =>
    `${guest} declined your offer to stay with you in ${stop}`,
  hostStopped: (host: string, stop: string) =>
    `${host} is no longer hosting in ${stop}, so you need a place again`,
  hostWithdrewInvite: (host: string, stop: string) =>
    `${host} is no longer hosting in ${stop}, so their invitation to you was withdrawn`,
  left: (guest: string, stop: string) =>
    `${guest} is no longer staying with you in ${stop}`,
  unknownMember: "A trip member",
} as const;

type LodgingNotificationTitle = (actor: string, stop: string) => string;

/**
 * Tells `recipientUids` about a lodging change `actorUid` made at the stop.
 * Runs after the change has committed, so a failure is logged and never
 * breaks the change itself.
 */
export async function notifyLodgingChange(
  tripId: string,
  stopRef: FirebaseFirestore.DocumentReference,
  actorUid: string,
  recipientUids: string[],
  title: LodgingNotificationTitle,
): Promise<void> {
  if (recipientUids.length === 0) return;
  try {
    const [stopDoc, names] = await Promise.all([
      stopRef.get(),
      resolveDisplayNames([actorUid]),
    ]);
    const stopName = (stopDoc.data()?.["name"] as string | undefined) ?? "";
    await writeNotificationsForLodgingUpdate(
      tripId,
      title(
        names[actorUid] ?? LODGING_NOTIFICATION_TITLES.unknownMember,
        stopName,
      ),
      recipientUids,
    );
  } catch (error) {
    console.error("Failed to send a lodging notification", error);
  }
}
