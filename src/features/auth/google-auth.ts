import { GoogleAuthProvider, signInWithCredential } from "@react-native-firebase/auth";
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from "@react-native-google-signin/google-signin";

import { auth } from "@/lib/firebase";

let configured = false;

function configureOnce(): void {
  if (configured) return;
  GoogleSignin.configure({});
  configured = true;
}

function isCancelled(error: unknown): boolean {
  return isErrorWithCode(error) && (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS);
}

// Shows Google's account picker, then signs in to Firebase with the Google ID token. The name comes from Google.
export async function signInWithGoogle(): Promise<void> {
  configureOnce();
  try {
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response) || !response.data.idToken) return;
    await signInWithCredential(auth, GoogleAuthProvider.credential(response.data.idToken));
  } catch (error) {
    if (isCancelled(error)) return;
    throw error;
  }
}

export async function signOutOfGoogle(): Promise<void> {
  configureOnce();
  await GoogleSignin.signOut();
}
