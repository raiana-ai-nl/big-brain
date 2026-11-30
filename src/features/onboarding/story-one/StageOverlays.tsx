import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { cue, ease } from "../story-clock";
import { fonts, palette } from "../theme";
import { CUE } from "./cues";

type TimeProps = { time: SharedValue<number> };

const CARD_SHRINK = 0.88;

export function ProfileCard({ time }: TimeProps) {
  const cardStyle = useAnimatedStyle(() => {
    const enter = cue(time.value, CUE.card, 0.45);
    const leave = cue(time.value, CUE.collapse, 0.5);
    return {
      opacity: enter * (1 - leave),
      transform: [{ translateY: 14 * (1 - enter) }, { scale: 1 - CARD_SHRINK * leave }],
    };
  });
  const barStyle = useAnimatedStyle(() => ({
    width: `${cue(time.value, CUE.importBar, 0.8, ease.linear) * 100}%`,
  }));

  return (
    <Animated.View style={[styles.card, cardStyle]}>
      <View style={styles.cardTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>A</Text>
        </View>
        <View style={styles.identity}>
          <Text style={styles.name}>Ana Souza</Text>
          <Text style={styles.role}>Product designer at Helix Medical</Text>
        </View>
      </View>
      <View style={[styles.skeleton, { width: "92%" }]} />
      <View style={[styles.skeleton, { width: "70%" }]} />
      <Text style={styles.importLabel}>Importing profile</Text>
      <View style={styles.importTrack}>
        <Animated.View style={[styles.importFill, barStyle]} />
      </View>
    </Animated.View>
  );
}

export function DevicePill({ time }: TimeProps) {
  const style = useAnimatedStyle(() => {
    const enter = cue(time.value, CUE.ring, 0.5);
    const leave = cue(time.value, CUE.gather, 0.4);
    return { opacity: enter * (1 - leave), transform: [{ translateY: 6 * (1 - enter) }] };
  });
  return (
    <Animated.View style={[styles.pill, style]}>
      <Text style={styles.pillText}>On this device only</Text>
    </Animated.View>
  );
}

export function StayMessage({ time }: TimeProps) {
  const style = useAnimatedStyle(() => {
    const enter = cue(time.value, CUE.message, 0.5);
    return { opacity: enter, transform: [{ translateX: -10 * (1 - enter) }] };
  });
  return (
    <Animated.View style={[styles.message, style]}>
      <Text style={styles.messageTitle}>Stays in your phone</Text>
      <Text style={styles.messageBody}>Your graph lives on this device.</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    alignSelf: "center",
    top: "47%",
    marginTop: -62,
    width: 248,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    shadowColor: palette.ink,
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
  },
  cardTop: { flexDirection: "row", gap: 10, alignItems: "center" },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: palette.person, alignItems: "center", justifyContent: "center" },
  identity: { flex: 1, minWidth: 0 },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  name: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  role: { fontFamily: fonts.body, fontSize: 12, color: palette.muted },
  skeleton: { height: 6, borderRadius: 3, backgroundColor: palette.line, marginTop: 8 },
  importLabel: { fontFamily: fonts.mono, fontSize: 10, color: palette.muted, marginTop: 12 },
  importTrack: { height: 3, borderRadius: 2, backgroundColor: palette.line, marginTop: 5, overflow: "hidden" },
  importFill: { height: "100%", backgroundColor: palette.accent },
  pill: {
    position: "absolute",
    alignSelf: "center",
    bottom: -2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.accent,
    backgroundColor: palette.surface,
  },
  pillText: { fontFamily: fonts.mono, fontSize: 11, color: palette.accent },
  message: { position: "absolute", left: "46%", right: 0, top: "47%", marginTop: -30, gap: 4 },
  messageTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 23, color: palette.ink },
  messageBody: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: palette.muted },
});
