import { Canvas, Circle, Path, Skia } from "@shopify/react-native-skia";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { cue, ease } from "../story-clock";
import { fonts, palette } from "../theme";
import { CUE, MATCH_SCORE } from "./cues";

const ICON_LINKS = Skia.Path.MakeFromSVGString("M5 6.5L10 4M10 4l5 3.5M5 6.5l1.5 7M15 7.5l-1 6.5M6.5 13.5h7.5")!;
const PIN = Skia.Path.MakeFromSVGString(
  "M6 1a3.6 3.6 0 0 0-3.6 3.6C2.4 7.4 6 11 6 11s3.6-3.6 3.6-6.4A3.6 3.6 0 0 0 6 1zm0 4.9a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z",
)!;
const ICON_DOTS = [
  { x: 5, y: 6.5, r: 1.9, color: palette.person },
  { x: 10, y: 4, r: 1.6, color: palette.skill },
  { x: 15, y: 7.5, r: 1.9, color: palette.person },
  { x: 6.5, y: 13.5, r: 1.6, color: palette.company },
  { x: 14, y: 14, r: 1.6, color: palette.skill },
];

function AppIcon() {
  return (
    <View style={styles.icon}>
      <Canvas style={styles.iconCanvas}>
        <Path path={ICON_LINKS} style="stroke" strokeWidth={1.2} strokeCap="round" color="rgba(251,251,253,0.55)" />
        {ICON_DOTS.map((dot) => (
          <Circle key={`${dot.x}-${dot.y}`} cx={dot.x} cy={dot.y} r={dot.r} color={dot.color} />
        ))}
      </Canvas>
    </View>
  );
}

function PlaceChip() {
  return (
    <View style={styles.place}>
      <Canvas style={styles.pin}>
        <Path path={PIN} color={palette.accent} />
      </Canvas>
      <Text style={styles.placeText}>Coffee Bar · Hall B · 3:40 PM</Text>
    </View>
  );
}

export function PushBanner({ time }: { time: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const appear = cue(time.value, CUE.push, 0.4);
    const settle = cue(time.value, CUE.push, 0.6, ease.pop);
    return { opacity: appear, transform: [{ translateY: -14 * (1 - settle) }, { scale: 0.97 + 0.03 * settle }] };
  });
  return (
    <Animated.View style={[styles.banner, style]} accessibilityRole="alert">
      <AppIcon />
      <View style={styles.text}>
        <View style={styles.top}>
          <Text style={styles.app}>BIG BRAIN</Text>
          <Text style={styles.when}>now</Text>
        </View>
        <Text style={styles.title}>You have a {MATCH_SCORE}% match</Text>
        <Text style={styles.body}>You both know Cypher and Python. Say hi in 10 minutes?</Text>
        <PlaceChip />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 20,
    backgroundColor: "rgba(251,251,253,0.96)",
    borderWidth: 1,
    borderColor: "rgba(18,24,38,0.06)",
    shadowColor: palette.ink,
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 14 },
  },
  icon: { width: 34, height: 34, borderRadius: 9, backgroundColor: palette.ink, alignItems: "center", justifyContent: "center" },
  iconCanvas: { width: 20, height: 20 },
  text: { flex: 1, minWidth: 0 },
  top: { flexDirection: "row", justifyContent: "space-between" },
  app: { fontFamily: fonts.bodySemibold, fontSize: 10, letterSpacing: 0.4, color: palette.muted },
  when: { fontFamily: fonts.body, fontSize: 10, color: palette.muted },
  title: { fontFamily: fonts.bodySemibold, fontSize: 13.5, color: palette.ink, marginTop: 2 },
  body: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: palette.ink, marginTop: 2 },
  place: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    backgroundColor: palette.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pin: { width: 12, height: 12 },
  placeText: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.accent },
});
