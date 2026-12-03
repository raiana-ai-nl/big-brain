import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

const ROUTE = "/more-matches";

// The one way into the assistant from Matches, always in the same place under the To review switch.
export function MoreMatchesButton() {
  const router = useRouter();
  return (
    <Pressable style={styles.row} onPress={() => router.push(ROUTE)} accessibilityRole="button" accessibilityLabel="Get more matches with your AI assistant">
      <View style={styles.spark}>
        <Icon name="sparkle" size={20} color={palette.interest} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>Get more matches</Text>
        <Text style={styles.sub}>Your AI assistant suggests what to add</Text>
      </View>
      <Icon name="chevron" size={16} color={palette.interest} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, marginHorizontal: 22, paddingVertical: 10, paddingLeft: 10, paddingRight: 14, borderRadius: 18, backgroundColor: palette.interestSoft },
  spark: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  sub: { fontFamily: fonts.body, fontSize: 12.5, color: palette.interest, marginTop: 1 },
});
