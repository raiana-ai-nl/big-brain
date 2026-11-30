import { Canvas, Picture, Skia } from "@shopify/react-native-skia";
import { StyleSheet } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import type { Intake } from "./intake-data";
import { drawIntake, type Size } from "./intake-renderer";

type IntakeCanvasProps = {
  time: SharedValue<number>;
  intake: Intake;
  size: Size;
};

export function IntakeCanvas({ time, intake, size }: IntakeCanvasProps) {
  const picture = useDerivedValue(() => {
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, size.width, size.height));
    drawIntake(canvas, intake, time.value, size);
    return recorder.finishRecordingAsPicture();
  });

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Picture picture={picture} />
    </Canvas>
  );
}
