import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

const BUILD_GRAPH_ROUTE = "/build-graph";
const WARNING_INK = "#8a5512";
const WARNING_BG = "#fdf4e3";
const WARNING_LINE = "#f0d9ac";

// Shown where the graph would be when the person skipped building it: why it matters and a way back to the LinkedIn PDF.
export function NoGraphCard() {
  const router = useRouter();
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.badge}>!</Text>
        <Text style={styles.title}>You don’t have a graph yet</Text>
      </View>
      <Text style={styles.body}>Braive matches you on your graph. Add your LinkedIn PDF so we can build it on this phone; until then there is nothing to match you on.</Text>
      <Pressable style={({ pressed }) => [styles.button, pressed && styles.pressed]} onPress={() => router.push(BUILD_GRAPH_ROUTE)} accessibilityRole="button">
        <Text style={styles.buttonText}>Add LinkedIn PDF</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, borderRadius: 18, borderWidth: 1, borderColor: WARNING_LINE, backgroundColor: WARNING_BG, padding: 16 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { width: 20, height: 20, borderRadius: 10, overflow: "hidden", backgroundColor: WARNING_INK, color: "#ffffff", textAlign: "center", lineHeight: 20, fontFamily: fonts.bodySemibold, fontSize: 12 },
  title: { flex: 1, fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  body: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: WARNING_INK },
  button: { height: 44, borderRadius: 14, backgroundColor: palette.ink, alignItems: "center", justifyContent: "center", marginTop: 2 },
  pressed: { opacity: 0.8 },
  buttonText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
});
