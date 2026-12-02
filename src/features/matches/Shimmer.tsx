import { Canvas, LinearGradient, Rect, vec } from "@shopify/react-native-skia";
import { useState, type ReactNode } from "react";
import { StyleSheet, View, type DimensionValue, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { useDerivedValue } from "react-native-reanimated";

import { useLoopClock } from "@/features/build-graph/pdf-scan/useLoopClock";

const SWEEP_SECONDS = 1.6;
const BAND = 110;
const BONE_COLOR = "#eceff4";
const LIGHT = ["rgba(255,255,255,0)", "rgba(255,255,255,0.8)", "rgba(255,255,255,0)"];

type BoneProps = { width?: DimensionValue; height: number; radius?: number; style?: StyleProp<ViewStyle> };

// A grey block where text, a chip or a button will be.
export function Bone({ width, height, radius = 6, style }: BoneProps) {
  return <View style={[{ width, height, borderRadius: radius, backgroundColor: BONE_COLOR }, style]} />;
}

function Sweep({ width, height, radius }: { width: number; height: number; radius: number }) {
  const time = useLoopClock(SWEEP_SECONDS);
  const x = useDerivedValue(() => -BAND + (width + 2 * BAND) * (time.get() / SWEEP_SECONDS));
  const start = useDerivedValue(() => vec(x.get() - BAND, 0));
  const end = useDerivedValue(() => vec(x.get() + BAND, height * 0.35));
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden" }]} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient start={start} end={end} colors={LIGHT} />
        </Rect>
      </Canvas>
    </View>
  );
}

// A placeholder in the shape of what is loading, with a soft light passing over it.
export function Shimmer({ style, radius = 0, children }: { style?: StyleProp<ViewStyle>; radius?: number; children: ReactNode }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const measure = (e: LayoutChangeEvent) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });
  return (
    <View style={style} onLayout={measure}>
      {children}
      {size.width > 0 && <Sweep width={size.width} height={size.height} radius={radius} />}
    </View>
  );
}
