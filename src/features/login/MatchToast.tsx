import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { fonts, palette } from "@/features/onboarding/theme";

import { matchReason, type Intake } from "./intake-data";

type MatchToastProps = {
  intake: Intake;
  matchIndex: number;
};

const FADE_MS = 400;
const LIFT = 10;
const HIDDEN = -1;

export function MatchToast({ intake, matchIndex }: MatchToastProps) {
  const visible = useSharedValue(0);
  const match = matchIndex === HIDDEN ? null : intake.matches[matchIndex];

  useEffect(() => {
    visible.set(withTiming(match ? 1 : 0, { duration: FADE_MS }));
  }, [match, visible]);

  const style = useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [{ translateY: LIFT * (1 - visible.get()) }],
  }));

  if (!match) return <Animated.View style={[styles.toast, style]} />;

  const nameA = intake.nodes[match.a].label;
  const nameB = intake.nodes[match.b].label;

  return (
    <Animated.View style={[styles.toast, style]} accessibilityRole="alert">
      <View style={styles.avatars}>
        <View style={styles.avatar}>
          <Text style={styles.initial}>{nameA.charAt(0)}</Text>
        </View>
        <View style={[styles.avatar, styles.overlap]}>
          <Text style={styles.initial}>{nameB.charAt(0)}</Text>
        </View>
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>MEETING SUGGESTION</Text>
        <Text style={styles.body}>
          {nameA} and {nameB} should meet
        </Text>
        <Text style={styles.reason}>{matchReason(intake, match)}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    shadowColor: palette.ink,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
  },
  avatars: { flexDirection: "row" },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: palette.surface,
    backgroundColor: palette.person,
    alignItems: "center",
    justifyContent: "center",
  },
  overlap: { marginLeft: -9 },
  initial: { fontFamily: fonts.bodySemibold, fontSize: 12, color: palette.surface },
  text: { flex: 1, minWidth: 0 },
  title: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.8, color: palette.accent },
  body: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink, marginTop: 2 },
  reason: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: palette.muted, marginTop: 2 },
});
