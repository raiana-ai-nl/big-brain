import { Canvas, Circle, Group, Line, vec, type Vector } from "@shopify/react-native-skia";
import { StyleSheet, View } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { useLoopClock } from "@/features/build-graph/pdf-scan/useLoopClock";
import { palette } from "@/features/onboarding/theme";

import { AVATAR_COLORS } from "./AnonAvatar";

const LOOP_SECONDS = 2.4;
const FIRST_NODE = 0.2;
const NODE_GAP = 0.22;
const NODE_GROW = 0.28;
const FADE_FROM = 1.9;
const SPOKE = 0.32;

function progress(time: number, start: number, length: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (time - start) / length));
}

type NodeProps = { time: SharedValue<number>; index: number; centre: Vector; target: Vector; radius: number; color: string };

function GrowingNode({ time, index, centre, target, radius, color }: NodeProps) {
  const grown = useDerivedValue(() => 1 - (1 - progress(time.get(), FIRST_NODE + index * NODE_GAP, NODE_GROW)) ** 3);
  const tip = useDerivedValue(() => vec(centre.x + (target.x - centre.x) * grown.get(), centre.y + (target.y - centre.y) * grown.get()));
  const size = useDerivedValue(() => radius * grown.get());
  return (
    <>
      <Line p1={centre} p2={tip} color="#c3c8d3" strokeWidth={1} />
      <Circle c={tip} r={size} color={color} />
    </>
  );
}

// The anonymous avatar while it loads: the nodes grow out one by one, then fade and start again.
export function GrowingGraph({ size = 44 }: { size?: number }) {
  const time = useLoopClock(LOOP_SECONDS);
  const art = size * 0.77;
  const centre = vec(art / 2, art / 2);
  const opacity = useDerivedValue(() => 1 - progress(time.get(), FADE_FROM, LOOP_SECONDS - FADE_FROM));
  const targets = AVATAR_COLORS.map((color, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / AVATAR_COLORS.length;
    return { color, target: vec(centre.x + Math.cos(angle) * art * SPOKE, centre.y + Math.sin(angle) * art * SPOKE) };
  });

  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.32 }]}>
      <Canvas style={{ width: art, height: art }}>
        <Group opacity={opacity}>
          {targets.map(({ color, target }, i) => (
            <GrowingNode key={i} time={time} index={i} centre={centre} target={target} radius={art * 0.076} color={color} />
          ))}
        </Group>
        <Circle c={centre} r={art * 0.135} color={palette.ink} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center" },
});
