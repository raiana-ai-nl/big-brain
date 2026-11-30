import { Canvas, Group, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from "@shopify/react-native-skia";
import { StyleSheet } from "react-native";

const HAND_SCALE = 1.1;
const VIEW = { width: 60, height: 90 } as const;

export const HAND_SIZE = { width: VIEW.width * HAND_SCALE, height: VIEW.height * HAND_SCALE } as const;
export const HAND_TIP = { x: 20 * HAND_SCALE, y: 3 * HAND_SCALE } as const;

const SILHOUETTE = Skia.Path.MakeFromSVGString(
  "M14 40 L14 9 C14 5.5 16.7 3 20 3 C23.3 3 26 5.5 26 9 L26 33 C27 30 30 29 32.5 29.5 C35.5 30 37.5 32.5 37.5 36 C38.5 33.8 41 33 43.2 33.6 C45.6 34.3 46.8 36.6 46.6 39.5 C47.8 38 50 37.6 51.8 38.6 C53.6 39.6 54.3 41.6 54 44 L53.2 60 C52.8 68 50.5 73 48 77 L47 88 L21 88 L20.5 80 C17 76 12 70 8.5 64 L3.4 56.5 C2 54.4 2.6 51.6 4.8 50.4 C7 49.2 9.6 49.8 11 51.8 L14 56 Z",
)!;
const KNUCKLES = Skia.Path.MakeFromSVGString("M26 41 C29.5 42.2 33.5 42.2 37.4 41 M37.6 43.2 C40.6 44 43.6 44 46.5 43.2")!;
const THUMB_CREASE = Skia.Path.MakeFromSVGString("M14 56 C16.5 60 18.5 62 21 63")!;

const SKIN_LIGHT = "#f3cfae";
const SKIN_DARK = "#dfa983";
const NAIL = "#f8e2d0";
const CREASE = "rgba(201,141,104,0.55)";
const SLEEVE = "#121826";
const CUFF = "#2c3446";

export function TapHand() {
  return (
    <Canvas style={styles.canvas}>
      <Group transform={[{ scale: HAND_SCALE }]}>
        <Path path={SILHOUETTE}>
          <LinearGradient start={vec(0, 0)} end={vec(VIEW.width, VIEW.height)} colors={[SKIN_LIGHT, SKIN_DARK]} />
        </Path>
        <RoundedRect x={16.4} y={5} width={7.2} height={8.5} r={3.6} color={NAIL} />
        <Path path={KNUCKLES} style="stroke" strokeWidth={0.9} strokeCap="round" color={CREASE} />
        <Path path={THUMB_CREASE} style="stroke" strokeWidth={0.9} strokeCap="round" color={CREASE} />
        <RoundedRect x={18} y={84} width={32} height={6} r={2} color={SLEEVE} />
        <Rect x={18} y={84} width={32} height={2.5} color={CUFF} />
      </Group>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  canvas: { width: HAND_SIZE.width, height: HAND_SIZE.height },
});
