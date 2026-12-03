import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/features/home/icons";
import { MeetScreen } from "@/features/met/MeetScreen";
import { fonts, palette } from "@/features/onboarding/theme";

const HOME_ROUTE = "/home";

// Also opened by another person's QR code: bigbrain://my-code?code=<their code>.
export default function MyCode() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // `scan=1`: opened from a "scan" button, so it starts on the scanner.
  const { code, scan } = useLocalSearchParams<{ code?: string; scan?: string }>();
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  back: { flexDirection: "row", alignItems: "center", gap: 4, height: 36, alignSelf: "flex-start" },
  chevron: { transform: [{ scaleX: -1 }] },
  backText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  title: { fontFamily: fonts.display, fontSize: 30, color: palette.ink, marginTop: 12, marginBottom: 18 },
});
