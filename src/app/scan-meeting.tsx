import { CameraView, useCameraPermissions } from "expo-camera";
import { Stack, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

const JOIN_PATH = /\/join\/([^/?#]+)/;

// A meeting's QR code holds https://<Big Brain>/join/<meeting id>, or the app link bigbrain://join?meeting=<id>.
function meetingIdFrom(data: string): string | null {
  const path = JOIN_PATH.exec(data);
  if (path) return decodeURIComponent(path[1]);
  try {
    return new URL(data).searchParams.get("meeting");
  } catch {
    return null;
  }
}

// The camera, looking for the QR code of a meeting someone else is recording. Reading one opens the join screen.
export default function ScanMeeting() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [permission, request] = useCameraPermissions();
  const [wrongCode, setWrongCode] = useState(false);
  const found = useRef(false);

  const onScanned = (data: string) => {
    if (found.current) return;
    const meeting = meetingIdFrom(data);
    if (!meeting) {
      setWrongCode(true);
      return;
    }
    found.current = true;
    router.replace({ pathname: "/join", params: { meeting } });
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
        <View style={styles.flip}>
          <Icon name="chevron" size={16} />
        </View>
        <Text style={styles.backText}>Meetings</Text>
      </Pressable>
      <Text style={styles.title}>Scan to join</Text>
      <Text style={styles.sub}>Point the camera at the QR code on the phone that is recording.</Text>
      <View style={styles.frame}>
        {permission?.granted ? (
          <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={({ data }: { data: string }) => onScanned(data)} />
        ) : (
          <View style={styles.ask}>
            <Text style={styles.askText}>{permission && !permission.canAskAgain ? "Allow the camera for Big Brain in Settings." : "The camera is needed to scan the code."}</Text>
            {(!permission || permission.canAskAgain) && (
              <Pressable onPress={request} style={styles.askButton} accessibilityRole="button">
                <Text style={styles.askButtonText}>Allow camera</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
      {wrongCode && <Text style={styles.wrong}>That code isn’t a meeting. Scan the one shown on the recording phone.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface, paddingHorizontal: 22, gap: 10 },
  back: { flexDirection: "row", alignItems: "center", gap: 4, height: 36 },
  flip: { transform: [{ scaleX: -1 }] },
  backText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: palette.ink, marginTop: 8 },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
  frame: { height: 340, borderRadius: 22, overflow: "hidden", backgroundColor: palette.ink, marginTop: 8 },
  ask: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  askText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.surface, textAlign: "center" },
  askButton: { borderRadius: 14, paddingVertical: 10, paddingHorizontal: 16, backgroundColor: palette.surface },
  askButtonText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  wrong: { fontFamily: fonts.body, fontSize: 13, color: palette.school },
});
