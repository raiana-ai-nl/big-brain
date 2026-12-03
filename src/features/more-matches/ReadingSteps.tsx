import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { GrowingGraph } from "@/features/matches/GrowingGraph";
import { fonts, palette } from "@/features/onboarding/theme";

import type { SuggestionPhase } from "./useProfileSuggestions";

type Step = { phase: SuggestionPhase; title: string; detail: string };

const STEPS: Step[] = [
  { phase: "graph", title: "Read your graph", detail: "Your skills, interests and work, on this phone" },
  { phase: "event", title: "Looked at the event", detail: "Skills and interests people here have · counts only, no names" },
  { phase: "picking", title: "Picking what fits you", detail: "Close to what you have, and popular here" },
];

function StepDot({ state }: { state: "done" | "now" | "later" }) {
  if (state === "done")
    return (
      <View style={[styles.dot, styles.dotDone]}>
        <Icon name="check" size={13} color={palette.surface} />
      </View>
    );
  if (state === "now") return <ActivityIndicator style={styles.dot} color={palette.interest} />;
  return <View style={[styles.dot, styles.dotLater]} />;
}

// The honest progress of a run: three real steps, each done when it is.
export function ReadingSteps({ phase }: { phase: SuggestionPhase }) {
  const current = STEPS.findIndex((step) => step.phase === phase);
  return (
    <View>
      <View style={styles.art}>
        <GrowingGraph size={150} />
      </View>
      {STEPS.map((step, index) => (
        <View key={step.phase} style={[styles.step, index < STEPS.length - 1 && styles.stepLine]}>
          <StepDot state={index < current ? "done" : index === current ? "now" : "later"} />
          <View style={styles.stepText}>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepDetail}>{step.detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { height: 190, borderRadius: 22, backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center", marginTop: 18, marginBottom: 8 },
  step: { flexDirection: "row", gap: 12, paddingVertical: 11 },
  stepLine: { borderBottomWidth: 1, borderBottomColor: palette.line },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 1 },
  dotDone: { backgroundColor: palette.accent },
  dotLater: { borderWidth: 2, borderColor: palette.line },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  stepDetail: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: palette.muted, marginTop: 2 },
});
