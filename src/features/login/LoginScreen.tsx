import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BraiveMark } from "@/features/brand/BraiveMark";
import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";

import { AuthForm } from "./AuthForm";
import { buildIntake, type Intake } from "./intake-data";
import { IntakeCanvas } from "./IntakeCanvas";
import { FORMED_BRAIN_TIME, type Size } from "./intake-renderer";
import { MatchToast } from "./MatchToast";
import { useToastMatch } from "./useIntakeState";
import { useKeyboardVisible } from "@/lib/useKeyboardVisible";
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
  return {
    people,
    entities: intake.nodes.length - people,
    relationships: intake.rels.length,
  };
}

export function LoginScreen() {
  const fontsLoaded = useOnboardingFonts();
  const insets = useSafeAreaInsets();
  const intake = useMemo(() => buildIntake(), []);
  const counts = useMemo(() => totals(intake), [intake]);
  const time = useLoginClock(FORMED_BRAIN_TIME);
  const toast = useToastMatch(time, intake);
  const { size, onLayout } = useLayoutSize();
  const keyboardVisible = useKeyboardVisible();

  if (!fontsLoaded) return <View style={styles.screen} />;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 },
        ]}
      >
        <View style={[styles.brain, keyboardVisible && styles.hidden]} onLayout={onLayout}>
          {size && (
            <Animated.View
              style={StyleSheet.absoluteFill}
              entering={FadeIn.duration(BRAIN_FADE_MS)}
            >
              <IntakeCanvas time={time} intake={intake} size={size} />
            </Animated.View>
          )}
          <MatchToast intake={intake} matchIndex={toast} />
        </View>
        <Text style={[styles.counter, keyboardVisible && styles.hidden]}>
          <Text style={styles.count}>{counts.people}</Text> people ·{" "}
          <Text style={styles.count}>{counts.entities}</Text> entities ·{" "}
          <Text style={styles.count}>{counts.relationships}</Text> relationships
        </Text>
        <View style={styles.brand}>
          <BraiveMark size={40} />
          <Text style={styles.wordmark}>Braive</Text>
        </View>
        <Text style={styles.tagline}>
          Join Braive and meet the people worth meeting here.
        </Text>
        <AuthForm />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1, backgroundColor: palette.surface },
  screen: { flex: 1, backgroundColor: palette.surface, paddingHorizontal: 24 },
  brain: { flex: 1 },
  hidden: { display: "none" },
  counter: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: palette.muted,
    textAlign: "center",
    marginTop: 6,
  },
  count: { color: palette.ink },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18 },
  wordmark: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.6,
    color: palette.ink,
  },
  tagline: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
    color: palette.muted,
    marginTop: 6,
  },
});
