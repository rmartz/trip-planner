import type { DocumentData } from "firebase/firestore";
import type { NonAccountMember } from "@/lib/types/non-account-member";
import { firebaseToMemberStay, memberStayToFirebase } from "./member-stay";

export function firebaseToNonAccountMember(
  nonAccountMemberId: string,
  tripId: string,
  data: DocumentData,
): NonAccountMember {
  return {
    nonAccountMemberId,
    tripId,
    name: (data["name"] as string | undefined) ?? "",
    proxiedBy: (data["proxiedBy"] as string | undefined) ?? "",
    proxiedByName: (data["proxiedByName"] as string | undefined) ?? "",
    claimToken: (data["claimToken"] as string | undefined) ?? "",
    claimedBy: data["claimedBy"] as string | undefined,
    ...firebaseToMemberStay(data),
  };
}

interface NonAccountMemberFirebaseData {
  name: string;
  proxiedBy: string;
  proxiedByName: string;
  claimToken: string;
  claimedBy?: string;
  arrivalDate?: string;
  departureDate?: string;
}

/**
 * Serialize a non-account member for Firestore. Optional fields are omitted
 * when absent: Firestore rejects `undefined` values, and the Admin SDK is not
 * configured with `ignoreUndefinedProperties`.
 */
export function nonAccountMemberToFirebase(
  member: Omit<NonAccountMember, "nonAccountMemberId" | "tripId">,
): NonAccountMemberFirebaseData {
  return {
    name: member.name,
    proxiedBy: member.proxiedBy,
    proxiedByName: member.proxiedByName,
    claimToken: member.claimToken,
    ...(member.claimedBy !== undefined && { claimedBy: member.claimedBy }),
    ...memberStayToFirebase(member),
  };
}
