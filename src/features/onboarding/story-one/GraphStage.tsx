import { Canvas, Group, RoundedRect, useFont, vec } from "@shopify/react-native-skia";
import { StyleSheet } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { cue, ease } from "../story-clock";
import { palette } from "../theme";
import { CUE } from "./cues";
import {
  ABSORB_SCALE,
  CENTRE,
  ENTITIES,
  LOCK_OFFSET,
  MINI_PHONE,
  PERSON_LOCK_OFFSET,
  STAGE,
  VEIL,
} from "./geometry";
import { BigLock, DashedRing, GraphEdge, GraphNode, LockBadge, MiniPhone, PersonNode } from "./stage-parts";

type GraphStageProps = {
  time: SharedValue<number>;
  width: number;
  height: number;
};

const LABEL_FONT = require("@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf");
const INITIAL_FONT = require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf");
const ABSORB_DURATION = 0.9;
const ABSORB_FADE_DELAY = 0.55;
const ABSORB_FADE = 0.35;
const DIMMED_GRAPH = 0.4;

function fitToStage(width: number, height: number) {
  const scale = Math.min(width / STAGE.width, height / STAGE.height);
  return [
    { translateX: (width - STAGE.width * scale) / 2 },
    { translateY: (height - STAGE.height * scale) / 2 },
    { scale },
  ];
}

function Veil({ time }: { time: SharedValue<number> }) {
  const opacity = useDerivedValue(() => cue(time.value, CUE.veil, 0.5));
  const transform = useDerivedValue(() => [{ scale: 0.96 + 0.04 * cue(time.value, CUE.veil, 0.5) }]);
  return (
    <Group transform={transform} origin={vec(CENTRE.x, CENTRE.y)} opacity={opacity}>
      <RoundedRect x={VEIL.x} y={VEIL.y} width={VEIL.width} height={VEIL.height} r={VEIL.radius} color={palette.veil} />
    </Group>
  );
}

function Graph({ time, labelFont, initialFont }: { time: SharedValue<number>; labelFont: ReturnType<typeof useFont>; initialFont: ReturnType<typeof useFont> }) {
  const opacity = useDerivedValue(() => 1 - (1 - DIMMED_GRAPH) * cue(time.value, CUE.veil, 0.5));
  return (
    <Group opacity={opacity}>
      <DashedRing time={time} />
      {ENTITIES.map((node, index) => (
        <GraphEdge key={`edge-${node.label}`} time={time} node={node} start={CUE.nodes[index]} />
      ))}
      {ENTITIES.map((node, index) => (
        <GraphNode key={`node-${node.label}`} time={time} node={node} start={CUE.nodes[index]} font={labelFont} />
      ))}
      <PersonNode time={time} initialFont={initialFont} />
      <LockBadge time={time} x={CENTRE.x + PERSON_LOCK_OFFSET} y={CENTRE.y - PERSON_LOCK_OFFSET} order={0} size={1.15} />
      {ENTITIES.map((node, index) => (
        <LockBadge key={`lock-${node.label}`} time={time} x={node.x + LOCK_OFFSET} y={node.y - LOCK_OFFSET} order={index + 1} size={1} />
      ))}
    </Group>
  );
}

export function GraphStage({ time, width, height }: GraphStageProps) {
  const labelFont = useFont(LABEL_FONT, 10);
  const initialFont = useFont(INITIAL_FONT, 14);
  const packTransform = useDerivedValue(() => {
    const progress = cue(time.value, CUE.absorb, ABSORB_DURATION, ease.absorb);
    return [
      { translateX: (MINI_PHONE.centreX - CENTRE.x) * progress },
      { translateY: (MINI_PHONE.centreY - CENTRE.y) * progress },
      { scale: 1 - (1 - ABSORB_SCALE) * progress },
    ];
  });
  const packOpacity = useDerivedValue(() => 1 - cue(time.value, CUE.absorb + ABSORB_FADE_DELAY, ABSORB_FADE));

  if (width === 0 || height === 0) return null;

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group transform={fitToStage(width, height)}>
        <MiniPhone time={time} />
        <Group transform={packTransform} origin={vec(CENTRE.x, CENTRE.y)} opacity={packOpacity}>
          <Veil time={time} />
          <Graph time={time} labelFont={labelFont} initialFont={initialFont} />
          <BigLock time={time} />
        </Group>
      </Group>
    </Canvas>
  );
}
