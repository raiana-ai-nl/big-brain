import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";
import { useKeyboardVisible } from "@/lib/useKeyboardVisible";
import type { Profile, ProfileExtras } from "@/linkedin/types";

import { ErrorText, Lead, PrimaryButton, StepHeader, Title } from "../ui";
import { graphNodeColors } from "./graph-count";
import { GrowingGraph } from "./GrowingGraph";
import { QUESTIONS } from "./questions";

type EditStepProps = {
  profile: Profile;
  fromPdf: boolean;
  extras: ProfileExtras;
  busy: boolean;
  error: string | null;
  onChangeProfile: (profile: Profile) => void;
  onChangeExtras: (extras: ProfileExtras) => void;
  onChooseAnother: () => void;
  onContinue: () => void;
};

const NAME_QUESTION = 0;

function initialOf(name: string | null): string {
  return name?.trim().charAt(0).toUpperCase() || "?";
}

export function EditStep({ profile, fromPdf, extras, busy, error, onChangeProfile, onChangeExtras, onChooseAnother, onContinue }: EditStepProps) {
  const [index, setIndex] = useState(0);
  const keyboardOpen = useKeyboardVisible();
  const question = QUESTIONS[index];
  const copy = fromPdf ? question.fromPdf : question.byHand;
  const isFirst = index === 0;
  const isLast = index === QUESTIONS.length - 1;
  const blocked = index === NAME_QUESTION && !profile.name?.trim();

  const next = () => (isLast ? onContinue() : setIndex(index + 1));
  const back = () => (isFirst ? onChooseAnother() : setIndex(index - 1));

  return (
    <View style={styles.step}>
      <StepHeader step={2} />
      <View style={styles.progress}>
        <Pressable onPress={back} hitSlop={10} accessibilityRole="button">
          <Text style={styles.back}>{isFirst && fromPdf ? "Use another PDF" : "Back"}</Text>
        </Pressable>
        <Text style={styles.position}>{`${index + 1} of ${QUESTIONS.length}`}</Text>
      </View>
      <ScrollView key={index} style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Title>{copy.title}</Title>
        <Lead>{copy.lead}</Lead>
        <question.Body profile={profile} extras={extras} onChangeProfile={onChangeProfile} onChangeExtras={onChangeExtras} />
      </ScrollView>
      {!keyboardOpen && <GrowingGraph initial={initialOf(profile.name)} colors={graphNodeColors(profile, extras, index)} />}
      <View style={styles.footer}>
        <ErrorText>{error}</ErrorText>
        <PrimaryButton label={isLast ? "Continue" : "Next"} onPress={next} busy={busy} disabled={blocked} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1 },
  progress: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14 },
  back: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  position: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  scroll: { flex: 1 },
  content: { paddingBottom: 16 },
  footer: { gap: 10, paddingTop: 12 },
});
