import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "@react-native-firebase/auth";

import { auth } from "@/lib/firebase";
import { notifyProfileChanged } from "@/lib/useAuthSession";

export type SignUpDetails = { name: string; email: string; password: string };
export type SignInDetails = { email: string; password: string };

export async function signUpWithEmail({ name, email, password }: SignUpDetails): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(user, { displayName: name.trim() });
  notifyProfileChanged();
}

export async function signInWithEmail({ email, password }: SignInDetails): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}
