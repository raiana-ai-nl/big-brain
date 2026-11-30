import { signInWithPhoneNumber, updateProfile, type ConfirmationResult } from "@react-native-firebase/auth";
import { useState } from "react";

import { auth } from "@/lib/firebase";
import { notifyProfileChanged } from "@/lib/useAuthSession";

import { authErrorMessage } from "./auth-errors";

export function usePhoneAuth() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = (phoneNumber: string) =>
    run(async () => {
      setConfirmation(await signInWithPhoneNumber(auth, phoneNumber));
    });

  const confirmCode = (code: string, name: string) =>
    run(async () => {
      if (!confirmation) return;
      const credential = await confirmation.confirm(code);
      if (!credential?.user) return;
      await updateProfile(credential.user, { displayName: name });
      notifyProfileChanged();
    });

  const changeNumber = () => {
    setConfirmation(null);
    setError(null);
  };

  return { busy, error, setError, codeSent: confirmation !== null, sendCode, confirmCode, changeNumber };
}
