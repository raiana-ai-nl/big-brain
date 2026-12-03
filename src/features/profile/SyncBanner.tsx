import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { usePendingSync } from "@/features/big-brain/pending-sync";
import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

const SYNC_ROUTE = "/join-big-brain";

// Shown on Me while the graph changed on this phone and Big Brain doesn't have it yet. Syncing is the person's choice.
export function SyncBanner() {
  const router = useRouter();
  const changedAt = usePendingSync();
  if (!changedAt) return null;
  return (
    <View style={styles.banner}>
      <View style={styles.head}>
        <View style={styles.dot} />
        <Text style={styles.title}>Changes not on the Big Brain yet</Text>
      </View>
      <Text style={styles.body}>They’re saved on your phone. Sync so your matches and tables use your new graph.</Text>
      <Pressable style={styles.button} onPress={() => router.push(SYNC_ROUTE)} accessibilityRole="button">
        <Icon name="network" size={16} color={palette.surface} />
        <Text style={styles.buttonText}>Sync to Big Brain</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { gap: 8, backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, padding: 14 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: palette.alert },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14.5, color: palette.ink },
  body: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted },
  button: { height: 42, borderRadius: 14, backgroundColor: palette.accent, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 2 },
  buttonText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
});
