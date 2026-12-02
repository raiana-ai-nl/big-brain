import { Canvas, Circle, DashPathEffect, Group, Path, Skia, type SkPath } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { Easing, useDerivedValue, type SharedValue } from "react-native-reanimated";

import { KIND_COLORS } from "@/features/dashboard/ProfileGraph";
import { cue, ease } from "@/features/onboarding/story-clock";
import { palette } from "@/features/onboarding/theme";

import type { JoinLayout } from "./join-layout";
import { NODE_RADIUS, PERSON_RADIUS } from "./join-layout";
import { CUE, FLOW_SECONDS, LIFT_SECONDS } from "./join-timeline";

type TimeProps = { time: SharedValue<number> };
type Point = { x: number; y: number };

const DOT_COLOR = "#c3c8d3";
const MERGED_DOT_COLOR = "#aab1bf";
const LINK_COLOR = "#d6dae2";
const SPOKE_COLOR = "rgba(18, 24, 38, 0.22)";
const BRAIN_DOT_RADIUS = 2.6;
const FLOW_SWING = 60;
const FLOW_TURN = (-30 * Math.PI) / 180;
const RING_CYCLE = 1.2;
const RING_CYCLES = 2;
const RING_GROWTH = 2.2;
const SLOT_GAP = 4;
const NODE_RIM = 2;
const EASE_IN_OUT = Easing.inOut(Easing.cubic);

function dotsPath(dots: Point[], radius: number): SkPath {
  const builder = Skia.PathBuilder.Make();
  dots.forEach((dot) => builder.addCircle(dot.x, dot.y, radius));
  return builder.detach();
}

function linesPath(lines: [Point, Point][]): SkPath {
  const builder = Skia.PathBuilder.Make();
  lines.forEach(([a, b]) => {
    builder.moveTo(a.x, a.y);
    builder.lineTo(b.x, b.y);
  });
  return builder.detach();
}

function Brain({ time, layout }: TimeProps & { layout: JoinLayout }) {
  const dots = useMemo(() => dotsPath(layout.dots, BRAIN_DOT_RADIUS), [layout]);
  const links = useMemo(() => linesPath(layout.links), [layout]);
  const opacity = useDerivedValue(() => cue(time.value, CUE.lift, 0.6));
  const mergedOpacity = useDerivedValue(() => cue(time.value, CUE.merge, 0.5));
  return (
    <Group opacity={opacity}>
      <Path path={links} style="stroke" strokeWidth={0.8} color={LINK_COLOR} />
      <Path path={dots} color={DOT_COLOR} />
      <Path path={dots} color={MERGED_DOT_COLOR} opacity={mergedOpacity} />
    </Group>
  );
}

function Slot({ time, layout }: TimeProps & { layout: JoinLayout }) {
  const opacity = useDerivedValue(() => 0.85 * cue(time.value, CUE.lift, 0.5) * (1 - cue(time.value, CUE.merge, 0.5)));
  return (
    <Circle cx={layout.hole.x} cy={layout.hole.y} r={layout.holeRadius + SLOT_GAP} style="stroke" strokeWidth={1} color={palette.accent} opacity={opacity}>
      <DashPathEffect intervals={[2, 3]} />
    </Circle>
  );
}

function Bridge({ time, line }: TimeProps & { line: [Point, Point] }) {
  const path = useMemo(() => linesPath([line]), [line]);
  const end = useDerivedValue(() => cue(time.value, CUE.merge + 0.1, 0.6));
  return <Path path={path} style="stroke" strokeWidth={0.9} color={palette.ink} opacity={0.3} start={0} end={end} />;
}

function MergeRing({ time, layout }: TimeProps & { layout: JoinLayout }) {
  const phase = useDerivedValue(() => {
    const age = time.value - CUE.merge;
    if (age < 0 || age > RING_CYCLE * RING_CYCLES) return -1;
    return (age % RING_CYCLE) / RING_CYCLE;
  });
  const r = useDerivedValue(() => (layout.holeRadius - SLOT_GAP) * (1 + RING_GROWTH * Math.max(0, phase.value)));
  const opacity = useDerivedValue(() => (phase.value < 0 ? 0 : 0.75 * (1 - phase.value)));
  return <Circle cx={layout.hole.x} cy={layout.hole.y} r={r} style="stroke" strokeWidth={1.2} color={palette.accent} opacity={opacity} />;
}

function UserGraph({ time, layout }: TimeProps & { layout: JoinLayout }) {
  const spokes = useMemo(() => linesPath(layout.nodes.map((n) => [{ x: 0, y: 0 }, n.offset] as [Point, Point])), [layout]);
  const transform = useDerivedValue(() => {
    const lift = cue(time.value, CUE.lift, LIFT_SECONDS, ease.out);
    const flow = EASE_IN_OUT(cue(time.value, CUE.flow, FLOW_SECONDS, ease.linear));
    const { start, lifted, landed } = layout;
    const fromX = start.centre.x + (lifted.centre.x - start.centre.x) * lift;
    const fromY = start.centre.y + (lifted.centre.y - start.centre.y) * lift;
    const fromScale = start.scale + (lifted.scale - start.scale) * lift;
    const rest = 1 - flow;
    const controlX = (lifted.centre.x + landed.centre.x) / 2 - FLOW_SWING;
    const controlY = (lifted.centre.y + landed.centre.y) / 2;
    const x = rest * rest * fromX + 2 * rest * flow * controlX + flow * flow * landed.centre.x;
    const y = rest * rest * fromY + 2 * rest * flow * controlY + flow * flow * landed.centre.y;
    const scale = fromScale + (landed.scale - fromScale) * flow;
    return [{ translateX: x }, { translateY: y }, { rotate: FLOW_TURN * Math.sin(Math.PI * flow) }, { scale }];
  });
  const meColor = useDerivedValue(() => (time.value >= CUE.anon ? palette.ink : palette.person));

  return (
    <Group transform={transform}>
      <Path path={spokes} style="stroke" strokeWidth={1.2} color={SPOKE_COLOR} />
      {layout.nodes.map((node, i) => (
        <Group key={`node-${i}`}>
          <Circle cx={node.offset.x} cy={node.offset.y} r={NODE_RADIUS + NODE_RIM} color={palette.surface} />
          <Circle cx={node.offset.x} cy={node.offset.y} r={NODE_RADIUS} color={KIND_COLORS[node.kind]} />
        </Group>
      ))}
      <Circle cx={0} cy={0} r={PERSON_RADIUS + NODE_RIM} color={palette.surface} />
      <Circle cx={0} cy={0} r={PERSON_RADIUS} color={meColor} />
    </Group>
  );
}

export function JoinCanvas({ time, layout }: TimeProps & { layout: JoinLayout }) {
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Brain time={time} layout={layout} />
      <Slot time={time} layout={layout} />
      {layout.bridges.map((line, i) => (
        <Bridge key={`bridge-${i}`} time={time} line={line} />
      ))}
      <UserGraph time={time} layout={layout} />
      <MergeRing time={time} layout={layout} />
    </Canvas>
  );
}
