import { Canvas, Circle, DashPathEffect, Line, vec } from "@shopify/react-native-skia";
import { useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import type { CommonKind, CommonThing } from "./in-common";

type Props = {
  myInitial: string;
  theirInitial: string;
  theirName: string;
  common: CommonThing[];
  onlyMine: number;
  onlyTheirs: number;
};

const ROW = 62;
const TOP = 26;
const BOTTOM = 58;
const MIN_HEIGHT = 170;
const PERSON = 19;
const NODE = 11;
const LABEL_WIDTH = 150;
const MAX_FAN = 14;
// The fan opens on the person's outer side and tilts up, so their name below stays clear.
const FAN_SPREAD = (Math.PI * 2) / 3;
const FAN_TILT = Math.PI / 6;
const FAN_COLORS = [palette.skill, palette.interest, palette.company, palette.school, palette.muted];
// The colour of the card the view sits on.
const CARD = "#f1f3f7";
const KIND_COLOR: Record<CommonKind, string> = { skill: palette.skill, interest: palette.interest, goal: palette.inkSoft };

type Point = { x: number; y: number };

// A faded fan of what only one person has, on their outer side.
function fan(centre: Point, side: -1 | 1, count: number) {
  const n = Math.min(count, MAX_FAN);
  return Array.from({ length: n }, (_, i) => {
    const angle = (side < 0 ? Math.PI + FAN_TILT : -FAN_TILT) + FAN_SPREAD * ((i + 0.5) / n - 0.5);
    const r = 30 + (i % 3) * 7;
    return { at: vec(centre.x + Math.cos(angle) * r, centre.y + Math.sin(angle) * r), color: FAN_COLORS[i % FAN_COLORS.length] };
  });
}

// A name under a node, on a small pill of the card's colour so the lines behind it don't run through the text.
function Label({ x, y, text, strong = false }: { x: number; y: number; text: string; strong?: boolean }) {
  return (
    <View pointerEvents="none" style={[styles.labelSlot, { left: x - LABEL_WIDTH / 2, top: y }]}>
      <Text style={[styles.label, strong && styles.labelStrong]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

// You and someone else side by side: you on the left, them on the right, each with a fan of what only they have, and
// what you have in common in a column between you, joined to both.
export function SideBySide({ myInitial, theirInitial, theirName, common, onlyMine, onlyTheirs }: Props) {
  const [width, setWidth] = useState(0);
  const height = Math.max(MIN_HEIGHT, TOP + common.length * ROW + BOTTOM - ROW / 2);
  const middleY = (height - BOTTOM / 2) / 2;
  const you = { x: width * 0.2, y: middleY };
  const them = { x: width * 0.8, y: middleY };
  const column = width / 2;
  const nodes = common.map((thing, i) => ({ thing, y: common.length === 1 ? middleY : TOP + i * ((height - TOP - BOTTOM) / Math.max(1, common.length - 1)) }));
  const fans = [...fan(you, -1, onlyMine).map((dot) => ({ ...dot, from: you })), ...fan(them, 1, onlyTheirs).map((dot) => ({ ...dot, from: them }))];
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View style={{ height }} onLayout={onLayout}>
      {width > 0 && (
        <>
          <Canvas style={{ width, height }}>
            {fans.map((dot, i) => (
              <Line key={`f${i}`} p1={vec(dot.from.x, dot.from.y)} p2={dot.at} color={palette.line} strokeWidth={1} />
            ))}
            {fans.map((dot, i) => (
              <Circle key={`d${i}`} c={dot.at} r={5} color={dot.color} opacity={0.45} />
            ))}
            {nodes.length === 0 && (
              <Line p1={vec(you.x, you.y)} p2={vec(them.x, them.y)} color={palette.line} strokeWidth={1.5}>
                <DashPathEffect intervals={[4, 5]} />
              </Line>
            )}
            {nodes.flatMap(({ thing, y }) =>
              [you, them].map((person, side) => (
                <Line key={`${thing.kind}:${thing.name}${side}`} p1={vec(person.x, person.y)} p2={vec(column, y)} color={KIND_COLOR[thing.kind]} strokeWidth={2} opacity={0.55} />
              )),
            )}
            {nodes.map(({ thing, y }) => (
              <Circle key={`${thing.kind}:${thing.name}`} c={vec(column, y)} r={NODE} color={KIND_COLOR[thing.kind]} />
            ))}
            <Circle c={vec(you.x, you.y)} r={PERSON} color={palette.person} />
            <Circle c={vec(them.x, them.y)} r={PERSON} color={palette.inkSoft} />
          </Canvas>
          <Text style={[styles.initial, { left: you.x - PERSON, top: you.y - PERSON }]}>{myInitial}</Text>
          <Text style={[styles.initial, { left: them.x - PERSON, top: them.y - PERSON }]}>{theirInitial}</Text>
          <Label x={you.x} y={you.y + PERSON + 4} text="You" />
          <Label x={them.x} y={them.y + PERSON + 4} text={theirName} />
          {nodes.map(({ thing, y }) => (
            <Label key={`${thing.kind}:${thing.name}`} x={column} y={y + NODE + 3} text={thing.name} strong />
          ))}
          {nodes.length === 0 && <Text style={[styles.nothing, { left: column - LABEL_WIDTH / 2, top: middleY - 26 }]}>Nothing in common yet</Text>}
          <Text style={[styles.only, styles.onlyLeft]}>{`${onlyMine} only you`}</Text>
          <Text style={[styles.only, styles.onlyRight]} numberOfLines={1}>{`${onlyTheirs} only ${theirName}`}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  initial: { position: "absolute", width: PERSON * 2, height: PERSON * 2, lineHeight: PERSON * 2, textAlign: "center", fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  labelSlot: { position: "absolute", width: LABEL_WIDTH, alignItems: "center" },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11.5, color: palette.inkSoft, backgroundColor: CARD, paddingHorizontal: 5, borderRadius: 6, overflow: "hidden" },
  labelStrong: { fontFamily: fonts.bodySemibold, fontSize: 12, color: palette.ink },
  nothing: { position: "absolute", width: LABEL_WIDTH, textAlign: "center", fontFamily: fonts.body, fontSize: 12, color: palette.muted },
  only: { position: "absolute", bottom: 4, fontFamily: fonts.mono, fontSize: 10.5, color: palette.muted, maxWidth: "48%" },
  onlyLeft: { left: 6 },
  onlyRight: { right: 6, textAlign: "right" },
});
