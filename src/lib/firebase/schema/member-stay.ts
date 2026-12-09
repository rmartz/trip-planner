import type { DocumentData } from "firebase/firestore";
import { isDateKey } from "@/lib/trips/stay";
import type { MemberStay } from "@/lib/trips/stay";

/** Reads optional arrival/departure date keys, dropping malformed values. */
export function firebaseToMemberStay(data: DocumentData): MemberStay {
  const arrivalDate = data["arrivalDate"] as unknown;
  const departureDate = data["departureDate"] as unknown;
  return {
    ...(isDateKey(arrivalDate) && { arrivalDate }),
    ...(isDateKey(departureDate) && { departureDate }),
  };
}

/** Writes arrival/departure date keys, omitting absent ones. */
export function memberStayToFirebase(stay: MemberStay): MemberStay {
  return {
    ...(stay.arrivalDate !== undefined && { arrivalDate: stay.arrivalDate }),
    ...(stay.departureDate !== undefined && {
      departureDate: stay.departureDate,
    }),
  };
}
