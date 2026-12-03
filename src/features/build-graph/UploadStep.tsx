import { Pressable, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import { PdfScanStage } from "./pdf-scan/PdfScanStage";
import { ErrorText, Lead, PrimaryButton, StepHeader, Title } from "./ui";

type UploadStepProps = {
  reading: boolean;
  error: string | null;
  onChoose: () => void;
  onSignOut: () => void;
  onSkip: () => void;
};

const HOW_TO = [
  "On linkedin.com, open your profile.",
  "Tap More, then Save to PDF.",
  "Save the file to Files or iCloud Drive, then choose it here.",
];

export function UploadStep({ reading, error, onChoose, onSignOut, onSkip }: UploadStepProps) {
  return (
    <View style={styles.step}>
      <StepHeader step={1} />
      <View style={styles.topRow}>
        <Pressable onPress={onSignOut} hitSlop={10} accessibilityRole="button" disabled={reading}>
          <Text style={styles.signOut}>Sign out</Text>
        </Pressable>
        <Pressable onPress={onSkip} hitSlop={10} accessibilityRole="button" disabled={reading}>
          <Text style={styles.skipText}>Skip for now</Text>
        </Pressable>
      </View>
      <Title>Build your graph from LinkedIn</Title>
      <Lead>Add your LinkedIn profile as a PDF. We read it on your phone and turn it into your graph.</Lead>
      <PdfScanStage />
      <View style={styles.howTo}>
        <Text style={styles.howToTitle}>Get your LinkedIn PDF</Text>
        {HOW_TO.map((line, index) => (
          <View key={line} style={styles.howToRow}>
            <Text style={styles.howToNumber}>{index + 1}</Text>
            <Text style={styles.howToText}>{line}</Text>
          </View>
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
      <PrimaryButton label={reading ? "Reading your profile…" : "Choose LinkedIn PDF"} busy={reading} onPress={onChoose} />
      <Text style={styles.privacy}>Your PDF is read on this phone and never uploaded.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1, gap: 12 },
  howTo: { borderWidth: 1, borderColor: palette.line, borderRadius: 16, padding: 14, gap: 8 },
  howToTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  howToRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  howToNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    overflow: "hidden",
    backgroundColor: palette.background,
    textAlign: "center",
    lineHeight: 22,
    fontFamily: fonts.mono,
    fontSize: 11,
    color: palette.ink,
  },
  howToText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.ink },
  topRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
  signOut: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  skipText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.person },
  privacy: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: palette.muted, textAlign: "center", marginTop: -4 },
});
