"use client";

import { useMutation } from "@tanstack/react-query";
import { deleteSession, signOut } from "@/services/auth";
import { hardNavigate } from "./hard-navigate";

async function endSession(): Promise<void> {
  // Clear the server session cookie first: the proxy authenticates every
  // route from it, so a Firebase-only sign-out would leave the user signed in.
  await deleteSession();
  await signOut();
}

export function useSignOut() {
  return useMutation({
    mutationFn: endSession,
    onSuccess: () => {
      hardNavigate("/sign-in");
    },
  });
}
