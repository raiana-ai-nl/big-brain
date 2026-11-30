import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { signOut } from "@/features/auth/sign-out";
import { palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";
import { isEmptyProfile, pickLinkedInProfile } from "@/linkedin/import-pdf";
import { useAuthSession } from "@/lib/useAuthSession";
import { useKeyboardVisible } from "@/lib/useKeyboardVisible";
import { saveProfile } from "@/linkedin/profile-graph";
import type { Profile, ProfileExtras } from "@/linkedin/types";

import { DoneStep } from "./DoneStep";
import { EditStep } from "./edit/EditStep";
import { emptyProfile, readyToSave } from "./profile-edits";
import { UploadStep } from "./UploadStep";

type Step = "upload" | "edit" | "done";

const NO_EXTRAS: ProfileExtras = { interests: [], goals: [] };
const NOTHING_FOUND = "We couldn't read a profile from this file. Use the PDF from LinkedIn's \"Save to PDF\".";
const READ_FAILED = "We couldn't open this PDF. Try another file.";
const SAVE_FAILED = "We couldn't save your graph. Try again.";
const HOME_ROUTE = "/home";
const LOGIN_ROUTE = "/login";
const KEYBOARD_GAP = 12;

export function BuildGraphFlow() {
  const fontsLoaded = useOnboardingFonts();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuthSession();
  const keyboardOpen = useKeyboardVisible();
  const [step, setStep] = useState<Step>("upload");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [extras, setExtras] = useState<ProfileExtras>(NO_EXTRAS);
  const [fromPdf, setFromPdf] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choosePdf = async () => {
    setBusy(true);
    setError(null);
    try {
      const read = await pickLinkedInProfile();
      if (!read) return;
      if (isEmptyProfile(read)) {
        setError(NOTHING_FOUND);
        return;
      }
      setProfile(read);
      setFromPdf(true);
      setStep("edit");
    } catch {
      setError(READ_FAILED);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!profile) return;
    const final = readyToSave(profile);
    setBusy(true);
    setError(null);
    try {
      await saveProfile(final, extras, user?.uid);
      setProfile(final);
      setStep("done");
    } catch {
      setError(SAVE_FAILED);
    } finally {
      setBusy(false);
    }
  };

  const fillByHand = () => {
    setError(null);
    setProfile(emptyProfile());
    setFromPdf(false);
    setStep("edit");
  };

  const chooseAnother = () => {
    setProfile(null);
    setExtras(NO_EXTRAS);
    setStep("upload");
  };

  const finish = () => router.replace(HOME_ROUTE);

  const leave = async () => {
    await signOut();
    router.replace(LOGIN_ROUTE);
  };

  if (!fontsLoaded) return <View style={styles.screen} />;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
      <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: keyboardOpen ? KEYBOARD_GAP : insets.bottom + 16 }]}>
        {step === "upload" && <UploadStep reading={busy} error={error} onChoose={choosePdf} onFillByHand={fillByHand} onSignOut={leave} />}
        {step === "edit" && profile && (
          <EditStep
            profile={profile}
            fromPdf={fromPdf}
            extras={extras}
            busy={busy}
            error={error}
            onChangeProfile={setProfile}
            onChangeExtras={setExtras}
            onChooseAnother={chooseAnother}
            onContinue={save}
          />
        )}
        {step === "done" && profile && <DoneStep profile={profile} extras={extras} onDone={finish} />}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1, backgroundColor: palette.surface },
  screen: { flex: 1, backgroundColor: palette.surface, paddingHorizontal: 24 },
});
