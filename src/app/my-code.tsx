import { Stack, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ComingSoon } from "@/features/home/ComingSoon";
import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

const HOME_ROUTE = "/home";

export default function MyCode() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const back = () => (router.canGoBack() ? router.back() : router.replace(HOME_ROUTE));
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <Pressable onPress={back} style={[styles.back, { top: insets.top + 8 }]} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
        <View style={styles.chevron}>
          <Icon name="chevron" size={16} />
        </View>
        <Text style={styles.backText}>Back</Text>
      </Pressable>
      <ComingSoon title="My code" body="Your QR code, and a scanner for someone else's, will live here." topGap={44} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  back: { position: "absolute", left: 18, zIndex: 1, flexDirection: "row", alignItems: "center", gap: 4 },
  chevron: { transform: [{ scaleX: -1 }] },
  backText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
});
