import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";
import { isEmptyProfile, readProfilePdf } from "@/linkedin/import-pdf";
import { saveProfile } from "@/linkedin/profile-graph";
import type { Profile, ProfileExtras } from "@/linkedin/types";

import { DoneStep } from "./DoneStep";
import { InterestsStep } from "./InterestsStep";
import { readyToSave } from "./profile-edits";
import { ReviewStep } from "./ReviewStep";
import { UploadStep } from "./UploadStep";

type Step = "upload" | "review" | "interests" | "done";

const NO_EXTRAS: ProfileExtras = { interests: [], goals: [] };
const NOTHING_FOUND = "We couldn't read a profile from this file. Use the PDF from LinkedIn's \"Save to PDF\".";
const READ_FAILED = "We couldn't open this PDF. Try another file.";
const SAVE_FAILED = "We couldn't save your graph. Try again.";
const HOME_ROUTE = "/";

export function BuildGraphFlow() {
  const fontsLoaded = useOnboardingFonts();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [step, setStep] = useState<Step>("upload");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [extras, setExtras] = useState<ProfileExtras>(NO_EXTRAS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choosePdf = async () => {
    setBusy(true);
    setError(null);
    try {
      const read = await readProfilePdf();
      if (!read) return;
      if (isEmptyProfile(read)) {
        setError(NOTHING_FOUND);
        return;
      }
      setProfile(read);
      setStep("review");
    } catch {
      setError(READ_FAILED);
    } finally {
      setBusy(false);
    }
  };

  const save = async (chosen: ProfileExtras) => {
    if (!profile) return;
    const final = readyToSave(profile);
    setBusy(true);
    setError(null);
    try {
      await saveProfile(final, chosen);
      setProfile(final);
      setExtras(chosen);
      setStep("done");
    } catch {
      setError(SAVE_FAILED);
    } finally {
      setBusy(false);
    }
  };

  const chooseAnother = () => {
    setProfile(null);
    setExtras(NO_EXTRAS);
    setStep("upload");
  };

  const finish = () => (router.canGoBack() ? router.back() : router.replace(HOME_ROUTE));

  if (!fontsLoaded) return <View style={styles.screen} />;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
      <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
        {step === "upload" && <UploadStep reading={busy} error={error} onChoose={choosePdf} />}
        {step === "review" && profile && (
          <ReviewStep profile={profile} onChange={setProfile} onChooseAnother={chooseAnother} onNext={() => setStep("interests")} />
        )}
        {step === "interests" && profile && (
          <InterestsStep
            profile={profile}
            extras={extras}
            saving={busy}
            error={error}
            onChange={setExtras}
            onSave={() => save(extras)}
            onSkip={() => save(NO_EXTRAS)}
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
