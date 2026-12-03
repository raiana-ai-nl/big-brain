import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/features/home/icons";
import { ConnectedPreview } from "@/features/met/connected/ConnectedPreview";
import { MeetScreen } from "@/features/met/MeetScreen";
import { fonts, palette } from "@/features/onboarding/theme";

const HOME_ROUTE = "/home";

// Also opened by another person's QR code: bigbrain://my-code?code=<their code>.
export default function MyCode() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // `scan=1`: opened from a "scan" button, so it starts on the scanner.
  const { code, scan } = useLocalSearchParams<{ code?: string; scan?: string }>();
  const [previewing, setPreviewing] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace(HOME_ROUTE));
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 22 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Pressable onPress={back} style={styles.back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
          <View style={styles.chevron}>
            <Icon name="chevron" size={16} />
          </View>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.title}>My code</Text>
        <MeetScreen key={code ?? "mine"} scannedCode={code} startScanning={scan === "1"} />
        {__DEV__ && (
          <Pressable onPress={() => setPreviewing(true)} style={styles.devLink} accessibilityRole="button">
            <Text style={styles.devText}>Preview connected moment (dev)</Text>
          </Pressable>
        )}
      </ScrollView>
      <ConnectedPreview visible={previewing} onClose={() => setPreviewing(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  back: { flexDirection: "row", alignItems: "center", gap: 4, height: 36, alignSelf: "flex-start" },
  chevron: { transform: [{ scaleX: -1 }] },
  backText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  title: { fontFamily: fonts.display, fontSize: 30, color: palette.ink, marginTop: 12, marginBottom: 18 },
  devLink: { alignSelf: "center", paddingVertical: 12, marginTop: 8 },
  devText: { fontFamily: fonts.mono, fontSize: 12, color: "#8a5512" },
});
