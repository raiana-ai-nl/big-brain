import { Canvas, Circle, DashPathEffect, Group, Path, Skia, type SkPath } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { Easing, useDerivedValue, type SharedValue } from "react-native-reanimated";

import { cue, ease } from "../story-clock";
import { palette } from "../theme";
import { CUE, FLOW_DURATION } from "./cues";
import {
  BRAIN_DOT,
  WEB_NODE,
  WEB_PERSON,
  WEB_RADIUS,
  WEB_TYPES,
  brainFrame,
  buildBrainLayout,
  flowStart,
  webOffsets,
  type Point,
  type StageSize,
} from "./layout";

type TimeProps = { time: SharedValue<number> };

const DOT_COLOR = "#c3c8d3";
const LINK_COLOR = "#d6dae2";
const ANON_COLOR = palette.ink;
const WEB_START_SCALE = 2.4;
const WEB_TURN = (-25 * Math.PI) / 180;
const WEB_SWING = 50;
const RING_CYCLE = 1.2;
const RING_CYCLES = 2;
const RING_GROWTH = 2.2;
const SLOT_GAP = 4;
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

function Bridge({ time, line }: TimeProps & { line: [Point, Point] }) {
  const path = useMemo(() => linesPath([line]), [line]);
  const end = useDerivedValue(() => cue(time.value, CUE.merge + 0.15, 0.6));
  return <Path path={path} style="stroke" strokeWidth={0.9} color={palette.ink} opacity={0.3} start={0} end={end} />;
}

function UserWeb({ time, from, hole, unit }: TimeProps & { from: Point; hole: Point; unit: number }) {
  const offsets = useMemo(() => webOffsets(unit), [unit]);
  const spokes = useMemo(() => linesPath(offsets.map((o) => [{ x: 0, y: 0 }, o] as [Point, Point])), [offsets]);
  const rim = useMemo(() => linesPath(offsets.map((o, i) => [o, offsets[(i + 1) % offsets.length]] as [Point, Point])), [offsets]);
  const opacity = useDerivedValue(() => {
    const progress = cue(time.value, CUE.flow, FLOW_DURATION, ease.linear);
    return Math.min(1, progress / 0.12);
  });
  const transform = useDerivedValue(() => {
    const progress = EASE_IN_OUT(cue(time.value, CUE.flow, FLOW_DURATION, ease.linear));
    const remaining = 1 - progress;
    const controlX = (from.x + hole.x) / 2 - WEB_SWING;
    const controlY = (from.y + hole.y) / 2;
    const x = remaining * remaining * from.x + 2 * remaining * progress * controlX + progress * progress * hole.x;
    const y = remaining * remaining * from.y + 2 * remaining * progress * controlY + progress * progress * hole.y;
    return [{ translateX: x }, { translateY: y }, { rotate: WEB_TURN * remaining }, { scale: WEB_START_SCALE + (1 - WEB_START_SCALE) * progress }];
  });

  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={rim} style="stroke" strokeWidth={0.8} color={ANON_COLOR} opacity={0.16} />
      <Path path={spokes} style="stroke" strokeWidth={0.9} color={ANON_COLOR} opacity={0.4} />
      {offsets.map((o, i) => (
        <Group key={`web-${i}`}>
          <Circle cx={o.x} cy={o.y} r={WEB_NODE * unit} color={WEB_TYPES[i]} />
          <Circle cx={o.x} cy={o.y} r={WEB_NODE * unit} color={palette.surface} style="stroke" strokeWidth={0.9} />
        </Group>
      ))}
      <Circle cx={0} cy={0} r={WEB_PERSON * unit} color={ANON_COLOR} />
      <Circle cx={0} cy={0} r={WEB_PERSON * unit} color={palette.surface} style="stroke" strokeWidth={1} />
    </Group>
  );
}

function MergeRing({ time, hole, radius }: TimeProps & { hole: Point; radius: number }) {
  const phase = useDerivedValue(() => {
    const age = time.value - CUE.merge;
    if (age < 0 || age > RING_CYCLE * RING_CYCLES) return -1;
    return (age % RING_CYCLE) / RING_CYCLE;
  });
  const r = useDerivedValue(() => radius * (1 + RING_GROWTH * Math.max(0, phase.value)));
  const opacity = useDerivedValue(() => (phase.value < 0 ? 0 : 0.7 * (1 - phase.value)));
  return <Circle cx={hole.x} cy={hole.y} r={r} style="stroke" strokeWidth={1.2} color={palette.accent} opacity={opacity} />;
}

function Slot({ time, hole, radius }: TimeProps & { hole: Point; radius: number }) {
  const opacity = useDerivedValue(() => 0.8 * cue(time.value, CUE.brain, 0.5) * (1 - cue(time.value, CUE.merge, 0.5)));
  return (
    <Circle cx={hole.x} cy={hole.y} r={radius} style="stroke" strokeWidth={1} color={palette.accent} opacity={opacity}>
      <DashPathEffect intervals={[2, 3]} />
    </Circle>
  );
}

export function BrainCanvas({ time, stage }: TimeProps & { stage: StageSize }) {
  const frame = useMemo(() => brainFrame(stage), [stage]);
  const layout = useMemo(() => buildBrainLayout(frame), [frame]);
  const dots = useMemo(() => dotsPath(layout.dots, BRAIN_DOT * frame.unit), [layout, frame]);
  const links = useMemo(() => linesPath(layout.links), [layout]);
  const from = useMemo(() => flowStart(stage), [stage]);
  const brainOpacity = useDerivedValue(() => cue(time.value, CUE.brain, 0.6));
  const webRadius = WEB_RADIUS * frame.unit;

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group opacity={brainOpacity}>
        <Path path={links} style="stroke" strokeWidth={0.8} color={LINK_COLOR} />
        <Path path={dots} color={DOT_COLOR} />
      </Group>
      <Slot time={time} hole={layout.hole} radius={webRadius + SLOT_GAP} />
      {layout.bridges.map((line, i) => (
        <Bridge key={`bridge-${i}`} time={time} line={line} />
      ))}
      <UserWeb time={time} from={from} hole={layout.hole} unit={frame.unit} />
      <MergeRing time={time} hole={layout.hole} radius={webRadius} />
    </Canvas>
  );
}
