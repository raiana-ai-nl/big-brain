import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, palette } from "@/features/onboarding/theme";

// A tab that exists in the menu but has no page yet.
export function ComingSoon({ title, body, topGap = 0 }: { title: string; body: string; topGap?: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 + topGap }]}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Coming soon</Text>
        <Text style={styles.emptyBody}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 22, backgroundColor: palette.surface },
  title: { fontFamily: fonts.display, fontSize: 30, color: palette.ink },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 12, paddingBottom: 80 },
  emptyTitle: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  emptyBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted, textAlign: "center" },
});
