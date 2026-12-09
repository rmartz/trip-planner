"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { deleteSession, signOut } from "@/services/auth";

async function endSession(): Promise<void> {
  // Clear the server session cookie first: the proxy authenticates every
  // route from it, so a Firebase-only sign-out would leave the user signed in.
  await deleteSession();
  await signOut();
}

export function useSignOut() {
  const router = useRouter();
  return useMutation({
    mutationFn: endSession,
    onSuccess: () => {
      router.replace("/sign-in");
    },
  });
}
