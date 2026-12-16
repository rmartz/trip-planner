"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import type { User } from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import * as Sentry from "@sentry/nextjs";
import { getClientAuth } from "@/lib/firebase/client";
import { getOrCreateUserProfile } from "@/services/user-profile";
import type { UserProfile } from "@/lib/types/user-profile";
import { useSessionSync } from "./use-session-sync";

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
  const [authResolved, setAuthResolved] = useState(false);
  useSessionSync(authResolved);

  useEffect(() => {
    let callId = 0;
    let lastUid: string | undefined;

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
      setAuthResolved(true);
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

    return onAuthStateChanged(getClientAuth(), (firebaseUser) => {
      void handleAuthChange(firebaseUser, ++callId);
    });
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
