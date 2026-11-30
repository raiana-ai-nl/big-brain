import {
  Circle,
  DashPathEffect,
  Group,
  LinearGradient,
  Path,
  RoundedRect,
  Skia,
  Text,
  vec,
  type SkFont,
} from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { cue, ease } from "../story-clock";
import { palette } from "../theme";
import { CUE, LOCK_STAGGER } from "./cues";
import {
  BIG_LOCK_RADIUS,
  CENTRE,
  ENTITY_RADIUS,
  LABEL_GAP,
  MINI_PHONE,
  MINI_PHONE_SCALE,
  PERSON_RADIUS,
  RING_RADIUS,
  type EntityNode,
} from "./geometry";

type TimeProps = { time: SharedValue<number> };

const NODE_TRAVEL = 0.7;
const NODE_FADE = 0.3;
const EDGE_DRAW = 0.6;
const START_SCALE = 0.2;
const RING_DASH_SPEED = 6;

const SMALL_SHACKLE = Skia.Path.MakeFromSVGString("M-1.8 -0.6 V-2 a1.8 1.8 0 0 1 3.6 0 V-0.6")!;
const LARGE_SHACKLE = Skia.Path.MakeFromSVGString("M7.5 11V8a4.5 4.5 0 0 1 9 0v3")!;
const SCREEN_SHACKLE = Skia.Path.MakeFromSVGString("M36 76.5V73.5a4 4 0 0 1 8 0v3")!;

export function GraphEdge({ time, node, start }: TimeProps & { node: EntityNode; start: number }) {
  const path = Skia.Path.MakeFromSVGString(`M${CENTRE.x} ${CENTRE.y} L${node.x} ${node.y}`)!;
  const end = useDerivedValue(() => cue(time.value, start, EDGE_DRAW));
  return <Path path={path} style="stroke" strokeWidth={1.4} color={palette.ink} opacity={0.28} start={0} end={end} />;
}

export function GraphNode({ time, node, start, font }: TimeProps & { node: EntityNode; start: number; font: SkFont | null }) {
  const opacity = useDerivedValue(() => cue(time.value, start, NODE_FADE));
  const transform = useDerivedValue(() => {
    const progress = cue(time.value, start, NODE_TRAVEL, ease.smooth);
    const remaining = 1 - progress;
    return [
      { translateX: (CENTRE.x - node.x) * remaining },
      { translateY: (CENTRE.y - node.y) * remaining },
      { scale: START_SCALE + (1 - START_SCALE) * progress },
    ];
  });
  const labelWidth = font ? font.measureText(node.label).width : 0;
  const labelY = node.labelAbove ? node.y - LABEL_GAP + 4 : node.y + LABEL_GAP;

  return (
    <Group transform={transform} origin={vec(node.x, node.y)} opacity={opacity}>
      <Circle cx={node.x} cy={node.y} r={ENTITY_RADIUS} color={node.color} />
      <Circle cx={node.x} cy={node.y} r={ENTITY_RADIUS} color={palette.surface} style="stroke" strokeWidth={2} />
      {font && <Text x={node.x - labelWidth / 2} y={labelY} text={node.label} font={font} color={palette.ink} />}
    </Group>
  );
}

export function PersonNode({ time, initialFont }: TimeProps & { initialFont: SkFont | null }) {
  const transform = useDerivedValue(() => [{ scale: cue(time.value, CUE.personPop, 0.5, ease.pop) }]);
  const initialWidth = initialFont ? initialFont.measureText("A").width : 0;
  return (
    <Group transform={transform} origin={vec(CENTRE.x, CENTRE.y)}>
      <Circle cx={CENTRE.x} cy={CENTRE.y} r={PERSON_RADIUS} color={palette.person} />
      <Circle cx={CENTRE.x} cy={CENTRE.y} r={PERSON_RADIUS} color={palette.surface} style="stroke" strokeWidth={2.5} />
      {initialFont && <Text x={CENTRE.x - initialWidth / 2} y={CENTRE.y + 5} text="A" font={initialFont} color={palette.surface} />}
    </Group>
  );
}

export function LockBadge({ time, x, y, order, size }: TimeProps & { x: number; y: number; order: number; size: number }) {
  const transform = useDerivedValue(() => [
    { translateX: x },
    { translateY: y },
    { scale: cue(time.value, CUE.lock + order * LOCK_STAGGER, 0.35, ease.pop) * size },
  ]);
  return (
    <Group transform={transform}>
      <Circle cx={0} cy={0} r={6} color={palette.surface} />
      <Circle cx={0} cy={0} r={6} color={palette.line} style="stroke" strokeWidth={1} />
      <Path path={SMALL_SHACKLE} style="stroke" strokeWidth={1.1} strokeCap="round" color={palette.ink} />
      <RoundedRect x={-2.6} y={-0.8} width={5.2} height={3.8} r={0.9} color={palette.ink} />
    </Group>
  );
}

export function DashedRing({ time }: TimeProps) {
  const opacity = useDerivedValue(() => 0.9 * cue(time.value, CUE.ring, 0.6));
  const phase = useDerivedValue(() => -time.value * RING_DASH_SPEED);
  return (
    <Circle cx={CENTRE.x} cy={CENTRE.y} r={RING_RADIUS} style="stroke" strokeWidth={1.3} color={palette.accent} opacity={opacity}>
      <DashPathEffect intervals={[3, 6]} phase={phase} />
    </Circle>
  );
}

export function BigLock({ time }: TimeProps) {
  const transform = useDerivedValue(() => [{ scale: cue(time.value, CUE.bigLock, 0.45, ease.pop) }]);
  const glyphSize = 26;
  const glyphScale = glyphSize / 24;
  return (
    <Group transform={transform} origin={vec(CENTRE.x, CENTRE.y)}>
      <Circle cx={CENTRE.x} cy={CENTRE.y} r={BIG_LOCK_RADIUS} color={palette.ink} />
      <Group transform={[{ translateX: CENTRE.x - glyphSize / 2 }, { translateY: CENTRE.y - glyphSize / 2 }, { scale: glyphScale }]}>
        <Path path={LARGE_SHACKLE} style="stroke" strokeWidth={2} strokeCap="round" color={palette.surface} />
        <RoundedRect x={5} y={11} width={14} height={10} r={2.5} color={palette.surface} />
      </Group>
    </Group>
  );
}

const GLOW_PEAK = 0.28;
const GLOW_RISE = 0.25;

export function MiniPhone({ time }: TimeProps) {
  const left = MINI_PHONE.centreX - (MINI_PHONE.viewWidth * MINI_PHONE_SCALE) / 2;
  const top = MINI_PHONE.centreY - MINI_PHONE.height / 2;
  const opacity = useDerivedValue(() => cue(time.value, CUE.gather, 0.5));
  const transform = useDerivedValue(() => {
    const progress = cue(time.value, CUE.gather, 0.6, ease.smooth);
    const scale = MINI_PHONE_SCALE * (0.94 + 0.06 * progress);
    return [{ translateX: left }, { translateY: top + 18 * (1 - progress) }, { scale }];
  });
  const glow = useDerivedValue(() => {
    const progress = cue(time.value, CUE.sealed, 1, ease.linear);
    if (progress <= 0 || progress >= 1) return 0;
    return progress < GLOW_RISE ? (GLOW_PEAK * progress) / GLOW_RISE : (GLOW_PEAK * (1 - progress)) / (1 - GLOW_RISE);
  });
  const lockTransform = useDerivedValue(() => [{ scale: cue(time.value, CUE.screenLock, 0.45, ease.pop) }]);

  return (
    <Group transform={transform} opacity={opacity}>
      <RoundedRect x={-1.2} y={34} width={2.4} height={11} r={1.2} color={palette.ink} />
      <RoundedRect x={-1.2} y={51} width={2.4} height={19} r={1.2} color={palette.ink} />
      <RoundedRect x={78.8} y={44} width={2.4} height={26} r={1.2} color={palette.ink} />
      <RoundedRect x={1} y={1} width={78} height={154} r={17}>
        <LinearGradient start={vec(0, 0)} end={vec(78, 154)} colors={[palette.inkSoft, palette.ink]} />
      </RoundedRect>
      <RoundedRect x={1.8} y={1.8} width={76.4} height={152.4} r={16.2} style="stroke" strokeWidth={1} color="rgba(255,255,255,0.14)" />
      <RoundedRect x={5} y={5} width={70} height={146} r={13}>
        <LinearGradient start={vec(0, 5)} end={vec(0, 151)} colors={[palette.surface, palette.screenBottom]} />
      </RoundedRect>
      <RoundedRect x={5} y={5} width={70} height={146} r={13} color={palette.accent} opacity={glow} />
      <RoundedRect x={30} y={10.5} width={20} height={6} r={3} color={palette.ink} />
      <Group transform={lockTransform} origin={vec(40, 78)}>
        <Circle cx={40} cy={78} r={15} color={palette.accentSoft} />
        <Path path={SCREEN_SHACKLE} style="stroke" strokeWidth={1.8} strokeCap="round" color={palette.accent} />
        <RoundedRect x={33.5} y={76} width={13} height={9.5} r={2.2} color={palette.accent} />
      </Group>
      <RoundedRect x={28} y={143} width={24} height={2.6} r={1.3} color="rgba(18,24,38,0.25)" />
    </Group>
  );
}
