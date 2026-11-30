import { signOut as signOutOfFirebase } from "@react-native-firebase/auth";

import { auth } from "@/lib/firebase";

import { signOutOfGoogle } from "./google-auth";

const GOOGLE_PROVIDER = "google.com";

export async function signOut(): Promise<void> {
  const usedGoogle = auth.currentUser?.providerData.some((info) => info.providerId === GOOGLE_PROVIDER) ?? false;
  if (usedGoogle) await signOutOfGoogle();
  await signOutOfFirebase(auth);
}
