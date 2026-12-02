import { StyleSheet, Text, View } from "react-native";

import type { Match } from "@/features/home/useMatches";
import { fonts, palette } from "@/features/onboarding/theme";

import { fitText, hasFit } from "./match-format";

// The fit percentage, or a dash in its place until the server sends one.
export function FitBadge({ match, size = 26 }: { match: Match; size?: number }) {
  const known = hasFit(match);
  return (
    <View style={styles.fit} accessibilityLabel={known ? `${fitText(match)} percent fit` : "Fit not known yet"}>
      <Text style={[styles.number, { fontSize: size, lineHeight: size + 2 }, !known && styles.unknown]}>
        {fitText(match)}
        {known && <Text style={[styles.pct, { fontSize: size * 0.55 }]}>%</Text>}
      </Text>
      <Text style={styles.label}>fit</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fit: { alignItems: "flex-end" },
  number: { fontFamily: fonts.display, color: palette.ink, letterSpacing: -0.5 },
  unknown: { color: palette.line },
  pct: { fontFamily: fonts.display },
  label: { fontFamily: fonts.mono, fontSize: 10, color: palette.muted },
});
