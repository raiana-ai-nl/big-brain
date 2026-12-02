import { Canvas, Circle, Line, Text as SkiaText, useFont, vec, type SkPoint } from "@shopify/react-native-skia";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useDerivedValue, useFrameCallback, useSharedValue, withSpring, type SharedValue } from "react-native-reanimated";

import { fonts, palette } from "@/features/onboarding/theme";

import { graphNodeCount } from "./graph-count";

type Size = { width: number; height: number };

const SEMIBOLD_FONT = require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf");
const MAX_NODES = 48;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const PERSON_RADIUS = 15;
const NODE_RADIUS = 5;
const EDGE_OPACITY = 0.14;
const INNER_GAP = 0.28;
const EDGE_PADDING = 14;
const DRIFT = 2.5;
const DRIFT_SPEED_X = 0.8;
const DRIFT_SPEED_Y = 0.6;
const PHASE_STEP = 1.7;
const MILLISECONDS = 1000;
const GROW_SPRING = { damping: 11, stiffness: 110 };

function nodePosition(index: number, { width, height }: Size): SkPoint {
  const spread = INNER_GAP + (1 - INNER_GAP) * Math.sqrt((index + 1) / MAX_NODES);
  const angle = index * GOLDEN_ANGLE;
  return {
    x: width / 2 + (width / 2 - EDGE_PADDING) * spread * Math.cos(angle),
    y: height / 2 + (height / 2 - EDGE_PADDING) * spread * Math.sin(angle),
  };
}

function useSeconds(): SharedValue<number> {
  const seconds = useSharedValue(0);
  useFrameCallback((frame) => {
    seconds.set(frame.timeSinceFirstFrame / MILLISECONDS);
  });
  return seconds;
}

type NodeProps = { index: number; color: string; target: SkPoint; centre: SkPoint; seconds: SharedValue<number> };

function GrowingNode({ index, color, target, centre, seconds }: NodeProps) {
  const grow = useSharedValue(0);

  useEffect(() => {
    grow.set(withSpring(1, GROW_SPRING));
  }, [grow]);

  const point = useDerivedValue(() => {
    const progress = grow.get();
    const phase = index * PHASE_STEP;
    const t = seconds.get();
    return {
      x: centre.x + (target.x - centre.x) * progress + Math.sin(t * DRIFT_SPEED_X + phase) * DRIFT,
      y: centre.y + (target.y - centre.y) * progress + Math.cos(t * DRIFT_SPEED_Y + phase) * DRIFT,
    };
  });
  const cx = useDerivedValue(() => point.get().x);
  const cy = useDerivedValue(() => point.get().y);
  const radius = useDerivedValue(() => NODE_RADIUS * Math.max(0, grow.get()));

  return (
    <>
      <Line p1={centre} p2={point} color={palette.ink} opacity={EDGE_OPACITY} strokeWidth={1} />
      <Circle cx={cx} cy={cy} r={radius} color={color} />
    </>
  );
}

export function GrowingGraph({ initial, colors }: { initial: string; colors: string[] }) {
  const [size, setSize] = useState<Size | null>(null);
  const font = useFont(SEMIBOLD_FONT, 13);
  const seconds = useSeconds();
  const measure = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };
  const shown = colors.slice(0, MAX_NODES);
  const centre = size ? vec(size.width / 2, size.height / 2) : vec(0, 0);
  const initialWidth = font ? font.measureText(initial).width : 0;

  const count = graphNodeCount(colors);

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>Your graph</Text>
        <Text style={styles.count}>{`${count} ${count === 1 ? "node" : "nodes"}`}</Text>
      </View>
      <View style={styles.stage} onLayout={measure} accessibilityLabel={`Your graph has ${count} nodes`}>
        {size && (
          <Canvas style={StyleSheet.absoluteFill}>
            {shown.map((color, index) => (
              <GrowingNode key={index} index={index} color={color} target={nodePosition(index, size)} centre={centre} seconds={seconds} />
            ))}
            <Circle c={centre} r={PERSON_RADIUS} color={palette.person} />
            {font && <SkiaText x={centre.x - initialWidth / 2} y={centre.y + 4.5} text={initial} font={font} color={palette.surface} />}
          </Canvas>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: palette.background, borderWidth: 1, borderColor: palette.line, borderRadius: 16, paddingHorizontal: 14, paddingTop: 12, marginTop: 16 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  count: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  stage: { height: 160 },
});
