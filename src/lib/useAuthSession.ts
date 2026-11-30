import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState } from "react";

import { auth } from "@/lib/firebase";

export type AuthSession = {
  user: User | null;
  isLoading: boolean;
};

const loadingSession: AuthSession = { user: null, isLoading: true };

export function useAuthSession(): AuthSession {
  const [session, setSession] = useState(loadingSession);

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setSession({ user, isLoading: false });
    });
  }, []);

  return session;
}
