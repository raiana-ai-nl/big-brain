import { Canvas, Circle, DashPathEffect, Line, Path, Skia, vec, type Vector } from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useDerivedValue } from "react-native-reanimated";

import { useLoopClock } from "@/features/build-graph/pdf-scan/useLoopClock";
import { fonts, palette } from "@/features/onboarding/theme";

type Props = { initial: string; eventLabel: string };

type Dot = { at: Vector; r: number; color: string; faded: boolean };

const HEIGHT = 190;
const LABEL_SPACE = 26;
const DASH = [4, 4];
const DASH_LOOP_SECONDS = 1.2;
const CLOUD_SIZE = 18;
const CLOUD_LINK_DISTANCE = 0.14;
const SEED = 11;

// The topics being weighed: spread top, middle and bottom of the cloud, so the reaching links fan out.
const PICKED: { x: number; y: number; color: string }[] = [
  { x: 0.8, y: 0.14, color: palette.interest },
  { x: 0.83, y: 0.5, color: palette.skill },
  { x: 0.79, y: 0.86, color: palette.interest },
];

const MINE: { dx: number; dy: number; color: string }[] = [
  { dx: 0.09, dy: -0.36, color: palette.company },
  { dx: -0.1, dy: 0.33, color: palette.interest },
  { dx: 0.1, dy: 0.33, color: palette.skill },
];

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The event's topics as a loose cloud on the right: a few picked ones large, the rest faded.
function cloud(width: number, height: number): Dot[] {
  const random = seeded(SEED);
  const rest = Array.from({ length: CLOUD_SIZE }, (_, i) => ({
    at: vec(width * (0.6 + random() * 0.35), height * (0.08 + random() * 0.84)),
    r: 4.5,
    color: i % 3 === 0 ? palette.skill : palette.interest,
    faded: true,
  }));
  const picked = PICKED.map(({ x, y, color }) => ({ at: vec(width * x, height * y), r: 9, color, faded: false }));
  return [...rest, ...picked];
}

function cloudLinks(dots: Dot[], width: number): [Vector, Vector][] {
  return dots.flatMap((a, i) => dots.slice(i + 1).filter((b) => Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) < width * CLOUD_LINK_DISTANCE).map((b): [Vector, Vector] => [a.at, b.at]));
}

const dashedPath = (from: Vector, to: Vector) => Skia.Path.MakeFromSVGString(`M ${from.x} ${from.y} L ${to.x} ${to.y}`)!;

// "Reading the room": your graph on the left, the event's topics on the right, and links reaching from one of your
// topics to the ones the assistant is weighing. Only a picture: no real names are drawn.
export function ReadingRoomArt({ initial, eventLabel }: Props) {
  const [width, setWidth] = useState(0);
  const time = useLoopClock(DASH_LOOP_SECONDS);
  const phase = useDerivedValue(() => -(time.get() / DASH_LOOP_SECONDS) * (DASH[0] + DASH[1]) * 2);
  const height = HEIGHT - LABEL_SPACE;

  const art = useMemo(() => {
    if (width === 0) return null;
    const me = vec(width * 0.2, height * 0.5);
    const mine = MINE.map(({ dx, dy, color }) => ({ at: vec(me.x + width * dx, me.y + height * dy), color }));
    const bridge = vec(width * 0.37, height * 0.47);
    const dots = cloud(width, height);
    const picked = dots.filter((dot) => !dot.faded).map((dot) => dot.at);
    return { me, mine, bridge, dots, links: cloudLinks(dots, width), reaches: picked.map((to) => dashedPath(bridge, to)) };
  }, [width, height]);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View style={styles.box} onLayout={onLayout}>
      {art && (
        <>
          <Canvas style={{ width, height }}>
            {art.links.map(([a, b], i) => (
              <Line key={`l${i}`} p1={a} p2={b} color="#d6dae2" strokeWidth={1} />
            ))}
            {[...art.mine.map((node) => node.at), art.bridge].map((at, i) => (
              <Line key={`m${i}`} p1={art.me} p2={at} color="#9fb4ea" strokeWidth={1.3} />
            ))}
            {art.reaches.map((path, i) => (
              <Path key={`r${i}`} path={path} style="stroke" strokeWidth={1.6} color={palette.interest} opacity={0.85}>
                <DashPathEffect intervals={DASH} phase={phase} />
              </Path>
            ))}
            {art.dots.map((dot, i) => (
              <Circle key={`d${i}`} c={dot.at} r={dot.r} color={dot.color} opacity={dot.faded ? 0.5 : 1} />
            ))}
            {art.mine.map((node, i) => (
              <Circle key={`n${i}`} c={node.at} r={6.5} color={node.color} />
            ))}
            <Circle c={art.bridge} r={7} color={palette.interest} />
            <Circle c={art.me} r={17} color={palette.person} />
          </Canvas>
          <Text style={[styles.initial, { left: art.me.x - 17, top: art.me.y - 17 }]}>{initial}</Text>
        </>
      )}
      <View style={styles.labels}>
        <Text style={styles.label}>your graph</Text>
        <Text style={styles.label} numberOfLines={1}>
          {eventLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: HEIGHT, borderRadius: 22, backgroundColor: "#f1f3f7", marginTop: 18, marginBottom: 8, overflow: "hidden" },
  initial: { position: "absolute", width: 34, height: 34, lineHeight: 34, textAlign: "center", fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  labels: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 22, height: LABEL_SPACE },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11.5, color: palette.inkSoft, flexShrink: 1 },
});
