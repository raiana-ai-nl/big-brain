import { Canvas, Group, useFont } from "@shopify/react-native-skia";
import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { useDerivedValue } from "react-native-reanimated";

import { cue } from "@/features/onboarding/story-clock";

import { ROWS, STAGE, TIMING } from "./geometry";
import { EntityNode, GraphEdge, PdfPage, PersonNode, ScanLine } from "./stage-parts";
import { useLoopClock } from "./useLoopClock";

type Size = { width: number; height: number };

const SEMIBOLD_FONT = require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf");
const DESCRIPTION = "Your LinkedIn PDF is read on your phone and turned into your graph";

function fitToStage({ width, height }: Size) {
  const scale = Math.min(width / STAGE.width, height / STAGE.height);
  return [
    { translateX: (width - STAGE.width * scale) / 2 },
    { translateY: (height - STAGE.height * scale) / 2 },
    { scale },
  ];
}

export function PdfScanStage() {
  const time = useLoopClock(TIMING.loop);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const tagFont = useFont(SEMIBOLD_FONT, 7);
  const initialFont = useFont(SEMIBOLD_FONT, 13);
  const opacity = useDerivedValue(
    () => cue(time.value, 0, TIMING.pageIn) * (1 - cue(time.value, TIMING.fadeStart, TIMING.fadeDuration)),
  );

  const measure = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <View style={styles.stage} onLayout={measure} accessible accessibilityRole="image" accessibilityLabel={DESCRIPTION}>
      {size.width > 0 && (
        <Canvas style={StyleSheet.absoluteFill}>
          <Group transform={fitToStage(size)}>
            <Group opacity={opacity}>
              <PdfPage time={time} rows={ROWS} tagFont={tagFont} />
              <ScanLine time={time} />
              {ROWS.map((row) => (
                <GraphEdge key={`edge-${row.y}`} time={time} row={row} />
              ))}
              {ROWS.map((row) => (
                <EntityNode key={`node-${row.y}`} time={time} row={row} />
              ))}
              <PersonNode time={time} font={initialFont} />
            </Group>
          </Group>
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, minHeight: 170 },
});
