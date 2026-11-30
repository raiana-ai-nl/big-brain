import { Circle, DashPathEffect, Group, Line, Path, Rect, RoundedRect, Skia, Text, vec, type SkFont } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { Easing, useDerivedValue, type SharedValue } from "react-native-reanimated";

import { cue, ease } from "../story-clock";
import { palette } from "../theme";
import { AGENT_HOP, COMPARE_SHOW, CUE, MATCH_FOCUS, MATCH_TRACE } from "./cues";

export type Point = { x: number; y: number };
type TimeProps = { time: SharedValue<number> };

const EASE_IN_OUT = Easing.inOut(Easing.cubic);
const AGENT_SIZE = 7.2;
const AGENT_GLOW = 9;
const AGENT_SPIN = 2;
const AGENT_APPEAR = 0.4;
const AGENT_FADE = 0.6;
const PILL_HEIGHT = 16;
const PILL_PADDING = 5;
const YOU_RADIUS = 5.5;
const MATCH_RADIUS = 5.5;
const PULSE_SPEED = 1.2;
const PULSE_GROWTH = 14;
const VEIL_STRENGTH = 0.5;

function linePath(a: Point, b: Point) {
  const builder = Skia.PathBuilder.Make();
  builder.moveTo(a.x, a.y);
  builder.lineTo(b.x, b.y);
  return builder.detach();
}

type ScorePillProps = {
  x: number;
  y: number;
  text: string;
  color: string;
  font: SkFont | null;
  opacity: SharedValue<number>;
  alignRight?: boolean;
};

export function ScorePill({ x, y, text, color, font, opacity, alignRight = false }: ScorePillProps) {
  if (!font) return null;
  const width = font.measureText(text).width + PILL_PADDING * 2;
  const left = alignRight ? x - width : x;
  return (
    <Group opacity={opacity}>
      <RoundedRect x={left} y={y - PILL_HEIGHT / 2} width={width} height={PILL_HEIGHT} r={PILL_HEIGHT / 2} color={palette.surface} />
      <RoundedRect x={left} y={y - PILL_HEIGHT / 2} width={width} height={PILL_HEIGHT} r={PILL_HEIGHT / 2} color={color} style="stroke" strokeWidth={1} />
      <Text x={left + PILL_PADDING} y={y + 3.5} text={text} font={font} color={color} />
    </Group>
  );
}

export function Comparison({ time, from, to, at, score, font }: TimeProps & { from: Point; to: Point; at: number; score: number; font: SkFont | null }) {
  const path = useMemo(() => linePath(from, to), [from, to]);
  const alpha = useDerivedValue(() => {
    const age = time.value - at;
    if (age < 0 || age > COMPARE_SHOW || time.value >= CUE.match) return 0;
    return Math.min(1, age / 0.2, (COMPARE_SHOW - age) / 0.3);
  });
  const reach = useDerivedValue(() => cue(time.value, at, 0.35));
  const ringRadius = useDerivedValue(() => 6 + 3 * reach.value);
  const lineOpacity = useDerivedValue(() => 0.8 * alpha.value);
  const labelOpacity = useDerivedValue(() => (reach.value > 0.9 ? alpha.value : 0));
  return (
    <>
      <Path path={path} style="stroke" strokeWidth={1.2} color={palette.muted} opacity={lineOpacity} start={0} end={reach}>
        <DashPathEffect intervals={[3, 3]} />
      </Path>
      <Circle cx={to.x} cy={to.y} r={ringRadius} style="stroke" strokeWidth={1.2} color={palette.person} opacity={alpha} />
      <ScorePill x={to.x + 8} y={to.y - 12} text={`${score}%`} color={palette.muted} font={font} opacity={labelOpacity} />
    </>
  );
}

export function Agent({ time, points, offset }: TimeProps & { points: Point[]; offset: number }) {
  const state = useDerivedValue(() => {
    const travelled = (time.value - CUE.agents - offset) / AGENT_HOP;
    const hop = Math.max(0, Math.min(Math.floor(travelled), points.length - 2));
    const progress = EASE_IN_OUT(Math.min(1, Math.max(0, travelled - hop)));
    const a = points[hop];
    const b = points[hop + 1];
    const appear = Math.min(1, Math.max(0, travelled * AGENT_HOP) / AGENT_APPEAR);
    const fade = 1 - Math.min(1, Math.max(0, (time.value - CUE.match) / AGENT_FADE));
    return { x: a.x + (b.x - a.x) * progress, y: a.y + (b.y - a.y) * progress, fromX: a.x, fromY: a.y, visible: travelled < 0 ? 0 : appear * fade };
  });
  const from = useDerivedValue(() => vec(state.value.fromX, state.value.fromY));
  const to = useDerivedValue(() => vec(state.value.x, state.value.y));
  const cx = useDerivedValue(() => state.value.x);
  const cy = useDerivedValue(() => state.value.y);
  const trailOpacity = useDerivedValue(() => 0.5 * state.value.visible);
  const glowOpacity = useDerivedValue(() => 0.22 * state.value.visible);
  const bodyOpacity = useDerivedValue(() => state.value.visible);
  const transform = useDerivedValue(() => [
    { translateX: state.value.x },
    { translateY: state.value.y },
    { rotate: Math.PI / 4 + time.value * AGENT_SPIN },
  ]);
  return (
    <>
      <Line p1={from} p2={to} strokeWidth={2} color={palette.accent} opacity={trailOpacity} />
      <Circle cx={cx} cy={cy} r={AGENT_GLOW} color={palette.accent} opacity={glowOpacity} />
      <Group transform={transform} opacity={bodyOpacity}>
        <Rect x={-AGENT_SIZE / 2} y={-AGENT_SIZE / 2} width={AGENT_SIZE} height={AGENT_SIZE} color={palette.accent} />
        <Rect x={-AGENT_SIZE / 2} y={-AGENT_SIZE / 2} width={AGENT_SIZE} height={AGENT_SIZE} color={palette.surface} style="stroke" strokeWidth={1.2} />
      </Group>
    </>
  );
}

export function useMatchFocus(time: SharedValue<number>) {
  return useDerivedValue(() => cue(time.value, CUE.match, MATCH_FOCUS, ease.linear));
}

export function MatchSegment({ time, from, to, index, segments }: TimeProps & { from: Point; to: Point; index: number; segments: number }) {
  const path = useMemo(() => linePath(from, to), [from, to]);
  const end = useDerivedValue(() => {
    const reach = EASE_IN_OUT(cue(time.value, CUE.match + 0.3, MATCH_TRACE, ease.linear)) * segments;
    return Math.min(1, Math.max(0, reach - index));
  });
  const focus = useMatchFocus(time);
  return <Path path={path} style="stroke" strokeWidth={2.4} strokeCap="round" color={palette.accent} start={0} end={end} opacity={focus} />;
}

export function PathNode({ time, at, color }: TimeProps & { at: Point; color: string }) {
  const focus = useMatchFocus(time);
  return <Circle cx={at.x} cy={at.y} r={3.4} color={color} opacity={focus} />;
}

const LABEL_OFFSET = 10;

export function MatchNode({ time, at, you, font, score }: TimeProps & { at: Point; you: Point; font: SkFont | null; score: number }) {
  const labelOnLeft = at.x < you.x;
  const focus = useMatchFocus(time);
  const found = useDerivedValue(() => cue(time.value, CUE.match + 0.3 + MATCH_TRACE, 0.3, ease.linear));
  const pulse = useDerivedValue(() => ((time.value - CUE.match) * PULSE_SPEED) % 1);
  const pulseRadius = useDerivedValue(() => MATCH_RADIUS + 0.5 + Math.max(0, pulse.value) * PULSE_GROWTH);
  const pulseOpacity = useDerivedValue(() => focus.value * found.value * 0.6 * (1 - Math.max(0, pulse.value)));
  return (
    <>
      <Circle cx={at.x} cy={at.y} r={pulseRadius} style="stroke" strokeWidth={1.4} color={palette.accent} opacity={pulseOpacity} />
      <Group opacity={focus}>
        <Circle cx={at.x} cy={at.y} r={MATCH_RADIUS} color={palette.person} />
        <Circle cx={at.x} cy={at.y} r={MATCH_RADIUS} color={palette.surface} style="stroke" strokeWidth={1.5} />
      </Group>
      <ScorePill
        x={labelOnLeft ? at.x - LABEL_OFFSET : at.x + LABEL_OFFSET}
        y={at.y - 14}
        text={`${score}% match`}
        color={palette.accent}
        font={font}
        opacity={found}
        alignRight={labelOnLeft}
      />
    </>
  );
}

export function YouNode({ time, at, font }: TimeProps & { at: Point; font: SkFont | null }) {
  const appear = useDerivedValue(() => cue(time.value, CUE.brain, 0.6));
  const haloRadius = useDerivedValue(() => 11 + 1.5 * Math.sin(time.value * 3));
  const haloOpacity = useDerivedValue(() => 0.16 * appear.value);
  const labelWidth = font ? font.measureText("You").width : 0;
  return (
    <>
      <Circle cx={at.x} cy={at.y} r={haloRadius} color={palette.ink} opacity={haloOpacity} />
      <Group opacity={appear}>
        <Circle cx={at.x} cy={at.y} r={YOU_RADIUS} color={palette.ink} />
        <Circle cx={at.x} cy={at.y} r={YOU_RADIUS} color={palette.surface} style="stroke" strokeWidth={1.5} />
        {font && <Text x={at.x - labelWidth / 2} y={at.y + 20} text="You" font={font} color={palette.ink} />}
      </Group>
    </>
  );
}

export function FocusVeil({ time, width, height }: TimeProps & { width: number; height: number }) {
  const focus = useMatchFocus(time);
  const opacity = useDerivedValue(() => VEIL_STRENGTH * focus.value);
  return <Rect x={0} y={0} width={width} height={height} color={palette.surface} opacity={opacity} />;
}
