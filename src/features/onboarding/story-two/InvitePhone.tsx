import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { cue, ease, useFadeSlide } from "../story-clock";
import { fonts, palette } from "../theme";
import { CUE, SCREEN_STAGGER } from "./cues";
import { PHONE } from "./layout";
import { HAND_SIZE, HAND_TIP, TapHand } from "./TapHand";

type TimeProps = { time: SharedValue<number> };

const HAND_ANGLE = "-12deg";
const HAND_ENTRY = { x: 70, y: 190 } as const;
const HAND_EXIT = { x: 80, y: 200 } as const;
const PRESS_DEPTH = 0.07;
const BUTTON_PRESS = 0.05;
const RIPPLE_SCALE = 18;
const LABEL_FADE = 0.3;

function Reveal({ time, order, children }: TimeProps & { order: number; children: ReactNode }) {
  const style = useFadeSlide(time, CUE.screen + order * SCREEN_STAGGER, 0.45, 6);
  return <Animated.View style={style}>{children}</Animated.View>;
}

function pressAmount(time: number): number {
  "worklet";
  return cue(time, CUE.press, 0.15) * (1 - cue(time, CUE.approved, 0.2));
}

function Hand({ time }: TimeProps) {
  const style = useAnimatedStyle(() => {
    const enter = cue(time.value, CUE.handIn, 0.9, ease.smooth);
    const leave = cue(time.value, CUE.handOut, 0.7);
    const press = pressAmount(time.value);
    return {
      opacity: cue(time.value, CUE.handIn, 0.4) * (1 - leave),
      transform: [
        { translateX: HAND_ENTRY.x * (1 - enter) + HAND_EXIT.x * leave },
        { translateY: HAND_ENTRY.y * (1 - enter) + HAND_EXIT.y * leave + 2 * press },
        { rotate: HAND_ANGLE },
        { scale: 1 - PRESS_DEPTH * press },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.hand, style]}>
      <TapHand />
    </Animated.View>
  );
}

function JoinButton({ time }: TimeProps) {
  const button = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(cue(time.value, CUE.approved, 0.3), [0, 1], [palette.ink, palette.accent]),
    transform: [{ scale: 1 - BUTTON_PRESS * pressAmount(time.value) }],
  }));
  const ripple = useAnimatedStyle(() => {
    const progress = cue(time.value, CUE.press, 0.6);
    const visible = progress > 0 && progress < 1;
    return { opacity: visible ? 1 - progress : 0, transform: [{ scale: progress * RIPPLE_SCALE }] };
  });
  const ask = useAnimatedStyle(() => ({ opacity: 1 - cue(time.value, CUE.approved, LABEL_FADE) }));
  const done = useAnimatedStyle(() => ({ opacity: cue(time.value, CUE.approved, LABEL_FADE) }));
  return (
    <View>
      <Animated.View style={[styles.join, button]}>
        <Animated.View style={[styles.ripple, ripple]} />
        <Animated.View style={[styles.label, ask]}>
          <Text style={styles.joinText}>Join the Big Brain</Text>
        </Animated.View>
        <Animated.View style={[styles.label, done]}>
          <Text style={styles.joinText}>✓ Joined</Text>
        </Animated.View>
      </Animated.View>
      <Hand time={time} />
    </View>
  );
}

function SharingChip({ time }: TimeProps) {
  const style = useAnimatedStyle(() => {
    const progress = cue(time.value, CUE.sharing, 0.4);
    return { opacity: progress, transform: [{ scale: 0.94 + 0.06 * progress }] };
  });
  return (
    <Animated.View style={[styles.sharing, style]}>
      <View style={styles.sharingDot} />
      <Text style={styles.sharingText}>Sharing as u_7f3a9c</Text>
    </Animated.View>
  );
}

export function InvitePhone({ time }: TimeProps) {
  const phone = useAnimatedStyle(() => {
    const rise = cue(time.value, CUE.phone, 0.8, ease.smooth);
    const shrink = cue(time.value, CUE.shrink, 0.8, ease.smooth);
    return {
      opacity: cue(time.value, CUE.phone, 0.5),
      transform: [{ translateY: 24 * (1 - rise) }, { scale: 1 - (1 - PHONE.shrink) * shrink }],
    };
  });

  return (
    <Animated.View style={[styles.phone, phone]}>
      <View style={[styles.sideButton, styles.volume]} />
      <View style={[styles.sideButton, styles.power]} />
      <View style={styles.screen}>
        <View style={styles.island} />
        <View style={styles.status}>
          <Text style={styles.statusText}>9:41</Text>
          <View style={styles.battery}>
            <View style={styles.batteryLevel} />
          </View>
        </View>
        <Reveal time={time} order={0}>
          <View style={styles.badge}>
            <View style={styles.badgeDot} />
            <Text style={styles.badgeText}>RAIANA EVENT · LIVE</Text>
          </View>
        </Reveal>
        <Reveal time={time} order={1}>
          <Text style={styles.title}>{"You're at the Raiana Event"}</Text>
        </Reveal>
        <Reveal time={time} order={2}>
          <Text style={styles.body}>{"Join the Big Brain, the shared graph of everyone here, and we'll suggest people you should meet."}</Text>
        </Reveal>
        <Reveal time={time} order={3}>
          <View style={styles.people}>
            <View style={styles.dots}>
              <View style={[styles.avatar, { backgroundColor: palette.person }]} />
              <View style={[styles.avatar, styles.overlap, { backgroundColor: palette.skill }]} />
              <View style={[styles.avatar, styles.overlap, { backgroundColor: palette.company }]} />
            </View>
            <Text style={styles.peopleText}>128 people joined</Text>
          </View>
        </Reveal>
        <View style={styles.spacer} />
        <Reveal time={time} order={4}>
          <JoinButton time={time} />
          <Text style={styles.later}>Not now</Text>
        </Reveal>
        <SharingChip time={time} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  phone: {
    position: "absolute",
    alignSelf: "center",
    bottom: `${PHONE.bottomShare * 100}%`,
    height: `${PHONE.heightShare * 100}%`,
    aspectRatio: PHONE.aspect,
    padding: 5,
    borderRadius: 30,
    backgroundColor: palette.ink,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    transformOrigin: "50% 100%",
    shadowColor: palette.ink,
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 18 },
  },
  sideButton: { position: "absolute", width: 3, borderRadius: 2, backgroundColor: palette.ink },
  volume: { left: -3, top: "22%", height: "10%" },
  power: { right: -3, top: "28%", height: "14%" },
  screen: { flex: 1, borderRadius: 25, backgroundColor: palette.surface, paddingTop: 30, paddingHorizontal: 11, paddingBottom: 12 },
  island: { position: "absolute", top: 7, alignSelf: "center", width: 36, height: 11, borderRadius: 6, backgroundColor: palette.ink },
  status: { position: "absolute", top: 8, left: 15, right: 13, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusText: { fontFamily: fonts.bodySemibold, fontSize: 8, color: palette.ink },
  battery: { width: 13, height: 6.5, borderWidth: 1, borderColor: palette.ink, borderRadius: 2, padding: 1 },
  batteryLevel: { width: "70%", height: "100%", borderRadius: 1, backgroundColor: palette.ink },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: palette.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  badgeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: palette.accent },
  badgeText: { fontFamily: fonts.mono, fontSize: 7.5, letterSpacing: 0.4, color: palette.accent },
  title: { fontFamily: fonts.display, fontSize: 15, lineHeight: 17, color: palette.ink, marginTop: 10 },
  body: { fontFamily: fonts.body, fontSize: 10, lineHeight: 14.5, color: palette.muted, marginTop: 6 },
  people: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  dots: { flexDirection: "row" },
  avatar: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: palette.surface },
  overlap: { marginLeft: -5 },
  peopleText: { fontFamily: fonts.body, fontSize: 9, color: palette.muted },
  spacer: { flex: 1 },
  join: { height: 32, borderRadius: 10, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  label: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  joinText: { fontFamily: fonts.bodySemibold, fontSize: 11, color: palette.surface },
  ripple: { position: "absolute", width: 16, height: 16, borderRadius: 8, backgroundColor: "rgba(251,251,253,0.35)" },
  later: { fontFamily: fonts.body, fontSize: 10, color: palette.muted, textAlign: "center", marginTop: 8 },
  hand: {
    position: "absolute",
    left: "50%",
    top: "50%",
    marginLeft: -HAND_TIP.x,
    marginTop: -HAND_TIP.y,
    width: HAND_SIZE.width,
    height: HAND_SIZE.height,
    transformOrigin: [HAND_TIP.x, HAND_TIP.y, 0],
    zIndex: 3,
  },
  sharing: {
    position: "absolute",
    left: 12,
    right: 12,
    top: "44%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 10,
    paddingVertical: 8,
    shadowColor: palette.ink,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  sharingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.ink },
  sharingText: { fontFamily: fonts.mono, fontSize: 9.5, color: palette.ink },
});
