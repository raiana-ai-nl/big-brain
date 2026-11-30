import { StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import { ErrorText, Lead, Notice, PrimaryButton, StepHeader, Title } from "./ui";

type UploadStepProps = {
  reading: boolean;
  error: string | null;
  onChoose: () => void;
};

const HOW_TO = [
  "On linkedin.com, open your profile.",
  "Tap More, then Save to PDF.",
  "Save the file to Files or iCloud Drive, then choose it here.",
];

export function UploadStep({ reading, error, onChoose }: UploadStepProps) {
  return (
    <View style={styles.step}>
      <StepHeader step={1} label="YOUR PROFILE" />
      <Title>Build your graph</Title>
      <Lead>Add your LinkedIn profile as a PDF. We read it on your phone and turn it into your graph.</Lead>
      <View style={styles.howTo}>
        <Text style={styles.howToTitle}>Get your LinkedIn PDF</Text>
        {HOW_TO.map((line, index) => (
          <View key={line} style={styles.howToRow}>
            <Text style={styles.howToNumber}>{index + 1}</Text>
            <Text style={styles.howToText}>{line}</Text>
          </View>
        ))}
      </View>
      <View style={styles.spacer} />
      <Notice strong="Stays on your phone." body="The PDF is read here and never uploaded." />
      <ErrorText>{error}</ErrorText>
      <PrimaryButton label={reading ? "Reading your profile…" : "Choose PDF"} busy={reading} onPress={onChoose} />
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1, gap: 12 },
  howTo: { marginTop: 18, borderWidth: 1, borderColor: palette.line, borderRadius: 16, padding: 16, gap: 10 },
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
  spacer: { flex: 1 },
});
