import { Canvas, Circle, Group, Line, vec, type Vector } from "@shopify/react-native-skia";
import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useAnimatedScrollHandler, useDerivedValue, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

import { useLoopClock } from "@/features/build-graph/pdf-scan/useLoopClock";
import { palette } from "@/features/onboarding/theme";

const TRIGGER = 72;
const FADE_IN = 18;
const START_SPREAD = 96;
const END_SPREAD = 46;
const PERSON_RADIUS = 7;
const SHARED_RADIUS = 5;
const SATELLITE_LENGTH = 15;
const SATELLITE_RADIUS = 2.8;
const LINK_FROM = 0.6;
const PULSE_SECONDS = 1.1;
const RING_GROWTH = 20;
const FAN = 0.95;
const SPOKE_COLOR = "#c3c8d3";
const LINK_COLOR = "#9fb4ea";
const THEM_COLOR = "#9aa1ae";
const YOUR_KINDS = [palette.skill, palette.company, palette.school];
const THEIR_KINDS = [palette.interest, palette.skill, palette.company];

function clamp01(value: number): number {
  "worklet";
  return Math.min(1, Math.max(0, value));
}

function easeOut(value: number): number {
  "worklet";
  return 1 - (1 - value) ** 3;
}

// The scroll position the pull indicator follows. Pass `onScroll` to an Animated.ScrollView.
export function usePullScroll() {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });
  return { scrollY, onScroll };
}

type SatelliteProps = { owner: SharedValue<Vector>; angle: number; color: string; grow: SharedValue<number> };

function Satellite({ owner, angle, color, grow }: SatelliteProps) {
  const tip = useDerivedValue(() => {
    const length = SATELLITE_LENGTH * grow.get();
    return vec(owner.get().x + Math.cos(angle) * length, owner.get().y + Math.sin(angle) * length);
  });
  const radius = useDerivedValue(() => SATELLITE_RADIUS * grow.get());
  return (
    <>
      <Line p1={owner} p2={tip} color={SPOKE_COLOR} strokeWidth={1} />
      <Circle c={tip} r={radius} color={color} />
    </>
  );
}

type PersonProps = { centre: SharedValue<Vector>; facing: number; kinds: string[]; progress: SharedValue<number>; color: string };

function Person({ centre, facing, kinds, progress, color }: PersonProps) {
  const grow = useDerivedValue(() => easeOut(clamp01((progress.get() - 0.15) / 0.45)));
  const radius = useDerivedValue(() => PERSON_RADIUS * easeOut(clamp01(progress.get() / 0.35)));
  return (
    <>
      {kinds.map((kind, i) => (
        <Satellite key={i} owner={centre} angle={facing + (i - 1) * FAN} color={kind} grow={grow} />
      ))}
      <Circle c={centre} r={radius} color={color} />
    </>
  );
}

type Props = { scrollY: SharedValue<number>; refreshing: boolean; top: number };

// Pull to refresh as two graphs finding each other: you and someone else slide in, grow their nodes, and link through
// a shared node once the pull is far enough. While the matches reload, the shared node pulses.
export function PullToMatch({ scrollY, refreshing, top }: Props) {
  const { width } = useWindowDimensions();
  const centreX = width / 2;
  const clock = useLoopClock(PULSE_SECONDS);
  const active = useSharedValue(0);

  useEffect(() => {
    active.set(withTiming(refreshing ? 1 : 0, { duration: 250 }));
  }, [refreshing, active]);

  const pull = useDerivedValue(() => Math.max(0, -scrollY.get()));
  const progress = useDerivedValue(() => Math.max(clamp01(pull.get() / TRIGGER), active.get()));
  const centreY = useDerivedValue(() => top + Math.min(pull.get(), TRIGGER) / 2);
  const opacity = useDerivedValue(() => clamp01(pull.get() / FADE_IN));
  const spread = useDerivedValue(() => START_SPREAD - (START_SPREAD - END_SPREAD) * easeOut(progress.get()));
  const you = useDerivedValue(() => vec(centreX - spread.get(), centreY.get()));
  const them = useDerivedValue(() => vec(centreX + spread.get(), centreY.get()));
  const shared = useDerivedValue(() => vec(centreX, centreY.get()));
  const link = useDerivedValue(() => easeOut(clamp01((progress.get() - LINK_FROM) / (1 - LINK_FROM))));
  const yourTip = useDerivedValue(() => vec(you.get().x + (centreX - you.get().x) * link.get(), centreY.get()));
  const theirTip = useDerivedValue(() => vec(them.get().x + (centreX - them.get().x) * link.get(), centreY.get()));
  const beat = useDerivedValue(() => Math.sin((clock.get() / PULSE_SECONDS) * 2 * Math.PI));
  const sharedRadius = useDerivedValue(() => SHARED_RADIUS * link.get() * (1 + 0.25 * beat.get() * active.get()));
  const haloRadius = useDerivedValue(() => sharedRadius.get() + 2 * link.get());
  const ringRadius = useDerivedValue(() => SHARED_RADIUS + RING_GROWTH * (clock.get() / PULSE_SECONDS));
  const ringOpacity = useDerivedValue(() => (1 - clock.get() / PULSE_SECONDS) * active.get());

  return (
    <View style={[styles.layer, { height: top + TRIGGER + RING_GROWTH }]} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Group opacity={opacity}>
          <Line p1={you} p2={yourTip} color={LINK_COLOR} strokeWidth={1.4} />
          <Line p1={them} p2={theirTip} color={LINK_COLOR} strokeWidth={1.4} />
          <Person centre={you} facing={Math.PI} kinds={YOUR_KINDS} progress={progress} color={palette.person} />
          <Person centre={them} facing={0} kinds={THEIR_KINDS} progress={progress} color={THEM_COLOR} />
          <Circle c={shared} r={ringRadius} style="stroke" strokeWidth={1.2} color={palette.accent} opacity={ringOpacity} />
          <Circle c={shared} r={haloRadius} color="#ffffff" />
          <Circle c={shared} r={sharedRadius} color={palette.accent} />
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", top: 0, left: 0, right: 0 },
});
