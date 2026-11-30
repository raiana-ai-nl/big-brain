import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";

import { buildIntake, type Intake } from "./intake-data";
import { IntakeCanvas } from "./IntakeCanvas";
import { FORMED_BRAIN_TIME, type Size } from "./intake-renderer";
import { MatchToast } from "./MatchToast";
import { useToastMatch } from "./useIntakeState";
import { useLoginClock } from "./useLoginClock";

const BRAIN_FADE_MS = 600;

function useLayoutSize() {
  const [size, setSize] = useState<Size | null>(null);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };
  return { size, onLayout };
}

function totals(intake: Intake) {
  const people = intake.nodes.filter((node) => node.type === "person").length;
  return { people, entities: intake.nodes.length - people, relationships: intake.rels.length };
}

export function LoginScreen() {
  const fontsLoaded = useOnboardingFonts();
  const insets = useSafeAreaInsets();
  const intake = useMemo(() => buildIntake(), []);
  const counts = useMemo(() => totals(intake), [intake]);
  const time = useLoginClock(FORMED_BRAIN_TIME);
  const toast = useToastMatch(time, intake);
  const { size, onLayout } = useLayoutSize();

  if (!fontsLoaded) return <View style={styles.screen} />;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.brain} onLayout={onLayout}>
        {size && (
          <Animated.View style={StyleSheet.absoluteFill} entering={FadeIn.duration(BRAIN_FADE_MS)}>
            <IntakeCanvas time={time} intake={intake} size={size} />
          </Animated.View>
        )}
        <MatchToast intake={intake} matchIndex={toast} />
      </View>
      <Text style={styles.counter}>
        <Text style={styles.count}>{counts.people}</Text> people · <Text style={styles.count}>{counts.entities}</Text> entities ·{" "}
        <Text style={styles.count}>{counts.relationships}</Text> relationships
      </Text>
      <Text style={styles.wordmark}>Big Brain</Text>
      <Text style={styles.tagline}>Join Big Brain and meet the people worth meeting here.</Text>
      <View style={styles.actions}>
        <Pressable style={[styles.button, styles.primary]} accessibilityRole="button">
          <Text style={styles.primaryText}>Continue with Apple</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.secondary]} accessibilityRole="button">
          <Text style={styles.secondaryText}>Continue with Google</Text>
        </Pressable>
      </View>
      <Text style={styles.email}>Sign in with email instead</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface, paddingHorizontal: 24 },
  brain: { flex: 1 },
  counter: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, textAlign: "center", marginTop: 6 },
  count: { color: palette.ink },
  wordmark: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.6, color: palette.ink, marginTop: 18 },
  tagline: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: palette.muted, marginTop: 6 },
  actions: { gap: 10, marginTop: 22 },
  button: { height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: palette.ink },
  secondary: { borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface },
  primaryText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.surface },
  secondaryText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  email: { fontFamily: fonts.body, fontSize: 12, color: palette.muted, textAlign: "center", marginTop: 16 },
});
