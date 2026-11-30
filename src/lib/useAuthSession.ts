import { onAuthStateChanged, type User } from "@react-native-firebase/auth";
import { useEffect, useState } from "react";

import { auth } from "@/lib/firebase";

export type AuthSession = {
  user: User | null;
  isLoading: boolean;
};

const loadingSession: AuthSession = { user: null, isLoading: true };
const profileListeners = new Set<() => void>();

export function notifyProfileChanged(): void {
  profileListeners.forEach((listener) => listener());
}

export function useAuthSession(): AuthSession {
  const [session, setSession] = useState(loadingSession);

  useEffect(() => {
    const refresh = () => setSession({ user: auth.currentUser, isLoading: false });
    profileListeners.add(refresh);
    const unsubscribe = onAuthStateChanged(auth, (user) => setSession({ user, isLoading: false }));
    return () => {
      profileListeners.delete(refresh);
      unsubscribe();
    };
  }, []);

  return session;
}
