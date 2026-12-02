import { Canvas, Circle, Line, vec } from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, type GestureResponderEvent, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";

import { palette } from "@/features/onboarding/theme";

import type { DashboardNode, NodeKind } from "./load-graph";

type Props = { nodes: DashboardNode[]; selectedId: string | null; onSelect: (id: string | null) => void; style?: StyleProp<ViewStyle> };
type Placed = { node: DashboardNode; x: number; y: number; radius: number };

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
const HIT_RADIUS = 26;
const RINGS = [0.56, 0.9];

// The person sits in the centre; everything else is spread evenly around, on two alternating rings.
function place(nodes: DashboardNode[], width: number, height: number): Placed[] {
  const [person, ...others] = nodes;
  if (!person || width === 0 || height === 0) return [];
  const centre = { x: width / 2, y: height / 2 };
  const reach = Math.min(width, height) / 2 - NODE_RADIUS - 4;
  return [
    { node: person, ...centre, radius: PERSON_RADIUS },
    ...others.map((node, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / others.length;
      const distance = reach * RINGS[i % RINGS.length];
      return { node, x: centre.x + distance * Math.cos(angle), y: centre.y + distance * Math.sin(angle), radius: NODE_RADIUS };
    }),
  ];
}

// The user's own graph, drawn like the onboarding animation. No labels: tap a dot to select it.
export function ProfileGraph({ nodes, selectedId, onSelect, style }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const placed = useMemo(() => place(nodes, size.width, size.height), [nodes, size]);
  const centre = placed[0];

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };
  // Selects the nearest dot within reach of the finger; a tap on empty space clears the selection.
  const onPress = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    let nearest: Placed | null = null;
    let best = HIT_RADIUS;
    for (const p of placed) {
      const distance = Math.hypot(p.x - locationX, p.y - locationY);
      if (distance <= best) {
        best = distance;
        nearest = p;
      }
    }
    onSelect(nearest ? nearest.node.id : null);
  };

  return (
    <Pressable style={[styles.stage, style]} onLayout={onLayout} onPress={onPress} accessibilityLabel="Your graph">
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {centre
          ? placed.slice(1).map((p) => (
              <Line
                key={`link:${p.node.id}`}
                p1={vec(centre.x, centre.y)}
                p2={vec(p.x, p.y)}
                color={p.node.id === selectedId ? KIND_COLORS[p.node.kind] : palette.line}
                strokeWidth={p.node.id === selectedId ? 2 : 1}
              />
            ))
          : null}
        {placed.map((p) => (
          <Circle key={p.node.id} cx={p.x} cy={p.y} r={p.radius} color={KIND_COLORS[p.node.kind]} />
        ))}
        {placed
          .filter((p) => p.node.id === selectedId)
          .map((p) => (
            <Circle key="selected" cx={p.x} cy={p.y} r={p.radius + 5} color={KIND_COLORS[p.node.kind]} style="stroke" strokeWidth={2} />
          ))}
      </Canvas>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: "stretch", aspectRatio: 1 },
});
