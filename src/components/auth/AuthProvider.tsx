"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import type { User } from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import * as Sentry from "@sentry/nextjs";
import { getClientAuth } from "@/lib/firebase/client";
import { syncSessionWithUser } from "@/services/auth";
import { getOrCreateUserProfile } from "@/services/user-profile";
import type { UserProfile } from "@/lib/types/user-profile";

const SESSION_SYNC_RELOAD_KEY = "session-sync-reloaded";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | undefined;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: undefined,
  loading: true,
});

export function useAuthContext(): AuthContextValue {
  return useContext(AuthContext);
}

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let callId = 0;
    let lastUid: string | undefined;

    // A full page load is what drops every trace of data loaded as the wrong
    // user (query cache, router cache, component state). The flag allows one
    // reload per mismatch, so a session that never matches can't loop.
    const syncSession = async (firebaseUser: User) => {
      try {
        const changed = await syncSessionWithUser(firebaseUser);
        if (!changed) {
          sessionStorage.removeItem(SESSION_SYNC_RELOAD_KEY);
        } else if (sessionStorage.getItem(SESSION_SYNC_RELOAD_KEY) === null) {
          sessionStorage.setItem(SESSION_SYNC_RELOAD_KEY, "1");
          window.location.reload();
        } else {
          console.error("The session still didn't match after a reload.");
        }
      } catch (error) {
        console.error("Failed to sync the session:", error);
      }
    };

    const handleAuthChange = async (
      firebaseUser: User | null,
      currentId: number,
    ) => {
      // Query keys aren't scoped by user, so cached data belongs to whoever
      // was signed in when it loaded.
      const uid = firebaseUser?.uid;
      if (lastUid !== undefined && uid !== undefined && uid !== lastUid) {
        queryClient.clear();
      }
      lastUid = uid;
      // The first callback is the user restored on page load. Later ones come
      // from sign-in flows, which create the session themselves.
      if (currentId === 1 && firebaseUser !== null) {
        void syncSession(firebaseUser);
      }
      setUser(firebaseUser);
      Sentry.setUser(firebaseUser !== null ? { id: firebaseUser.uid } : null);
      if (firebaseUser !== null) {
        try {
          const userProfile = await getOrCreateUserProfile(firebaseUser);
          if (currentId === callId) {
            setProfile(userProfile);
          }
        } catch (error) {
          console.error("Failed to load user profile:", error);
        } finally {
          if (currentId === callId) {
            setLoading(false);
          }
        }
      } else {
        queryClient.clear();
        setProfile(undefined);
        setLoading(false);
      }
    };

    // Another tab or browser context may have switched the shared session
    // while this one was in the background.
    const handleVisibilityChange = () => {
      const currentUser = getClientAuth().currentUser;
      if (document.visibilityState === "visible" && currentUser !== null) {
        void syncSession(currentUser);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const unsubscribe = onAuthStateChanged(getClientAuth(), (firebaseUser) => {
      void handleAuthChange(firebaseUser, ++callId);
    });
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      unsubscribe();
    };
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
