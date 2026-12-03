import { Canvas, Circle, Line } from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, type GestureResponderEvent, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

import { fonts, palette } from "@/features/onboarding/theme";

import { fanOut, placeByCluster, type Placed, type Point } from "./graph-clusters";
import type { DashboardNode, NodeKind } from "./load-graph";

type Props = {
  nodes: DashboardNode[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  focusKind?: NodeKind | null;
  style?: StyleProp<ViewStyle>;
};
type MovingPoint = { x: SharedValue<number>; y: SharedValue<number> };
type Look = Point & { color: string; radius: number; opacity: number; spokeColor: string; spokeWidth: number; spokeOpacity: number; selected: boolean };
type Label = Point & { id: string; text: string; onRight: boolean; maxWidth: number };

export const KIND_COLORS: Record<NodeKind, string> = {
  person: palette.person,
  company: palette.company,
  school: palette.school,
  skill: palette.skill,
  certification: "#7a5cd6",
  award: "#c9a227",
  publication: "#4aa3c7",
  language: palette.muted,
  interest: palette.interest,
  target: palette.inkSoft,
};

const PERSON_RADIUS = 13;
const NODE_RADIUS = 8;
const FOCUS_RADIUS = 9;
const RING_GAP = 5;
const HIT_RADIUS = 26;
const HIDDEN = 0;
const FOCUS_SPOKE = 0.6;
const LABEL_GAP = 14;
const LABEL_HALF_LINE = 9;
const LABEL_EDGE = 12;
const MOVE = { duration: 480, easing: Easing.out(Easing.cubic) };

function useMoving(value: number): SharedValue<number> {
  const moving = useSharedValue(value);
  useEffect(() => {
    moving.value = withTiming(value, MOVE);
  }, [value, moving]);
  return moving;
}

function useMovingPoint(point: Point): MovingPoint {
  return { x: useMoving(point.x), y: useMoving(point.y) };
}

function lookOf(p: Placed, focusKind: NodeKind | null, selectedId: string | null): Look {
  const color = KIND_COLORS[p.node.kind];
  const selected = p.node.id === selectedId;
  const inFocus = focusKind !== null && p.node.kind === focusKind;
  const visible = focusKind === null || inFocus;
  const strong = selected || inFocus;
  return {
    x: p.x,
    y: p.y,
    color,
    selected,
    radius: inFocus ? FOCUS_RADIUS : NODE_RADIUS,
    opacity: visible ? 1 : HIDDEN,
    spokeColor: strong ? color : palette.line,
    spokeWidth: strong ? 2 : 1,
    spokeOpacity: visible ? (inFocus && !selected ? FOCUS_SPOKE : 1) : HIDDEN,
  };
}

function labelsOf(placed: Placed[], centre: Point, focusKind: NodeKind | null, selectedId: string | null, width: number): Label[] {
  const shown = placed.filter((p) => (focusKind ? p.node.kind === focusKind : p.node.id === selectedId));
  return shown.map((p) => {
    const onRight = p.x >= centre.x;
    const room = onRight ? width - p.x - LABEL_GAP - LABEL_EDGE : p.x - LABEL_GAP - LABEL_EDGE;
    return { id: p.node.id, text: p.node.title, x: p.x, y: p.y, onRight, maxWidth: Math.max(0, room) };
  });
}

function nearestTo(touch: Point, placed: Placed[], focusKind: NodeKind | null): Placed | null {
  let nearest: Placed | null = null;
  let best = HIT_RADIUS;
  for (const p of placed) {
    if (focusKind && p.node.kind !== focusKind) continue;
    const distance = Math.hypot(p.x - touch.x, p.y - touch.y);
    if (distance <= best) {
      best = distance;
      nearest = p;
    }
  }
  return nearest;
}

function NodeDot({ look, person }: { look: Look; person: MovingPoint }) {
  const x = useMoving(look.x);
  const y = useMoving(look.y);
  const radius = useMoving(look.radius);
  const opacity = useMoving(look.opacity);
  const spokeOpacity = useMoving(look.spokeOpacity);
  const from = useDerivedValue(() => ({ x: person.x.value, y: person.y.value }));
  const to = useDerivedValue(() => ({ x: x.value, y: y.value }));
  const ring = useDerivedValue(() => radius.value + RING_GAP);
  return (
    <>
      <Line p1={from} p2={to} color={look.spokeColor} strokeWidth={look.spokeWidth} opacity={spokeOpacity} />
      <Circle cx={x} cy={y} r={radius} color={look.color} opacity={opacity} />
      {look.selected ? <Circle cx={x} cy={y} r={ring} color={look.color} style="stroke" strokeWidth={2} /> : null}
    </>
  );
}

function NodeLabel({ label, width }: { label: Label; width: number }) {
  const x = useMoving(label.x);
  const y = useMoving(label.y);
  const place = useAnimatedStyle(() => {
    const top = y.value - LABEL_HALF_LINE;
    return label.onRight ? { left: x.value + LABEL_GAP, top } : { right: width - x.value + LABEL_GAP, top };
  });
  return (
    <Animated.Text numberOfLines={1} style={[styles.label, { maxWidth: label.maxWidth }, place]}>
      {label.text}
    </Animated.Text>
  );
}

// The user's own graph, drawn like the onboarding animation. Tap a dot to select it; a filter fans one kind out with labels.
export function ProfileGraph({ nodes, selectedId, onSelect, focusKind = null, style }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const whole = useMemo(() => placeByCluster(nodes, size.width, size.height), [nodes, size]);
  const shown = useMemo(() => (focusKind ? fanOut(whole, focusKind, size.width, size.height) : whole), [whole, focusKind, size]);
  const person = useMovingPoint(shown.centre);
  const labels = labelsOf(shown.placed, shown.centre, focusKind, selectedId, size.width);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };
  // Selects the nearest dot within reach of the finger; a tap on empty space clears the selection.
  const onPress = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    onSelect(nearestTo({ x: locationX, y: locationY }, shown.placed, focusKind)?.node.id ?? null);
  };

  return (
    <Pressable style={[styles.stage, style]} onLayout={onLayout} onPress={onPress} accessibilityLabel="Your graph">
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {shown.placed.map((p) => (
          <NodeDot key={p.node.id} look={lookOf(p, focusKind, selectedId)} person={person} />
        ))}
        <Circle cx={person.x} cy={person.y} r={PERSON_RADIUS} color={KIND_COLORS.person} />
      </Canvas>
      {labels.map((label) => (
        <NodeLabel key={label.id} label={label} width={size.width} />
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: "stretch", aspectRatio: 1, overflow: "hidden" },
  label: {
    position: "absolute",
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 18,
    color: palette.ink,
    backgroundColor: "rgba(241, 243, 247, 0.92)",
    borderRadius: 4,
    overflow: "hidden",
    paddingHorizontal: 4,
  },
});
