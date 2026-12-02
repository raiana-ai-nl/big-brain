import { Stack, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";

const HOME_ROUTE = "/home";

export default function Dashboard() {
  const fontsLoaded = useOnboardingFonts();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace(HOME_ROUTE));

  if (!fontsLoaded) return <View style={styles.screen} />;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <Pressable onPress={back} hitSlop={10} accessibilityRole="button" style={styles.backRow}>
        <Text style={styles.back}>Back</Text>
      </Pressable>
      <Text style={styles.title}>Dashboard</Text>
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Coming soon</Text>
        <Text style={styles.emptyBody}>Your matches and the people you meet at the event will show up here.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24, backgroundColor: palette.surface },
  backRow: { alignSelf: "flex-start" },
  back: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  title: { fontFamily: fonts.display, fontSize: 30, color: palette.ink, marginTop: 18 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 12 },
  emptyTitle: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  emptyBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted, textAlign: "center" },
});
