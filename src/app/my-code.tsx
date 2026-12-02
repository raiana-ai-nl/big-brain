import { Stack, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import { ComingSoon } from "@/features/home/ComingSoon";
import { fonts, palette } from "@/features/onboarding/theme";

export default function MyCode() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ headerShown: false, presentation: "modal" }} />
      <ComingSoon title="My code" body="Your QR code, and a scanner for someone else's, will live here." />
      <Pressable onPress={() => router.back()} style={styles.close} accessibilityRole="button">
        <Text style={styles.closeText}>Close</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  close: { position: "absolute", top: 18, right: 22, padding: 8 },
  closeText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.muted },
});
