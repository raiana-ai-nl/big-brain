import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { cue, useFadeSlide } from "../story-clock";
import { fonts, palette } from "../theme";
import { CUE } from "./cues";

type TimeProps = { time: SharedValue<number> };

const RIPPLE_SCALE = 18;
const LABEL_FADE = 0.3;

function ConnectButtonLabels({ time }: TimeProps) {
  const idle = useAnimatedStyle(() => ({ opacity: 1 - cue(time.value, CUE.connecting, LABEL_FADE) }));
  const busy = useAnimatedStyle(() => ({
    opacity: cue(time.value, CUE.connecting, LABEL_FADE) * (1 - cue(time.value, CUE.collapse, LABEL_FADE)),
  }));
  const done = useAnimatedStyle(() => ({ opacity: cue(time.value, CUE.collapse, LABEL_FADE) }));
  return (
    <>
      <Animated.View style={[styles.label, idle]}>
        <Text style={styles.primaryText}>Add LinkedIn PDF</Text>
      </Animated.View>
      <Animated.View style={[styles.label, busy]}>
        <ActivityIndicator size="small" color={palette.surface} />
        <Text style={styles.primaryText}>Reading your PDF…</Text>
      </Animated.View>
      <Animated.View style={[styles.label, done]}>
        <Text style={styles.primaryText}>LinkedIn PDF added</Text>
      </Animated.View>
    </>
  );
}

function Ripple({ time }: TimeProps) {
  const style = useAnimatedStyle(() => {
    const progress = cue(time.value, CUE.tap, 0.6);
    const visible = progress > 0 && progress < 1;
    return { opacity: visible ? 1 - progress : 0, transform: [{ scale: progress * RIPPLE_SCALE }] };
  });
  return <Animated.View style={[styles.ripple, style]} />;
}

export function ConnectOptions({ time }: TimeProps) {
  const enter = useFadeSlide(time, CUE.options, 0.5);
  return (
    <Animated.View style={[styles.options, enter]}>
      <View style={[styles.button, styles.primary]}>
        <Ripple time={time} />
        <ConnectButtonLabels time={time} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  options: { gap: 10, marginTop: 12 },
  button: { height: 50, borderRadius: 14, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: palette.ink },
  label: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.surface },
  ripple: { position: "absolute", width: 16, height: 16, borderRadius: 8, backgroundColor: "rgba(251,251,253,0.35)" },
});
