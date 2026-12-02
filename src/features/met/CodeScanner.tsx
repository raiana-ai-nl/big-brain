import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import { readCode } from "./meet-code";

// The camera, looking for another person's Big Brain code. Calls `onCode` once, with the first one it reads.
export function CodeScanner({ onCode }: { onCode: (code: string) => void }) {
  const [permission, request] = useCameraPermissions();
  const found = useRef(false);

  if (!permission) return <View style={styles.frame} />;
  if (!permission.granted) {
    return (
      <View style={[styles.frame, styles.ask]}>
        <Text style={styles.note}>
          {permission.canAskAgain ? "The camera is needed to scan their code." : "Allow the camera for Big Brain in Settings, or type their code below."}
        </Text>
        {permission.canAskAgain && (
          <Pressable onPress={request} style={styles.button} accessibilityRole="button">
            <Text style={styles.buttonText}>Allow camera</Text>
          </Pressable>
        )}
      </View>
    );
  }
  return (
    <View style={styles.frame}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={({ data }) => {
          const code = readCode(data);
          if (!code || found.current) return;
          found.current = true;
          onCode(code);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 260, borderRadius: 20, overflow: "hidden", backgroundColor: palette.ink },
  ask: { alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  note: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.surface, textAlign: "center" },
  button: { borderRadius: 14, paddingVertical: 10, paddingHorizontal: 16, backgroundColor: palette.surface },
  buttonText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
});
