import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

type DecisionButtonsProps = { onDecide: (accept: boolean) => void; disabled?: boolean; tall?: boolean; no?: string; yes?: string };

// Pass and Meet (or other labels for the same no and yes). A pass on a match is final: the server never lets it turn into a yes.
export function DecisionButtons({ onDecide, disabled = false, tall = false, no = "Pass", yes = "Meet" }: DecisionButtonsProps) {
  const height = tall ? 50 : 42;
  return (
    <View style={styles.row}>
      <Pressable style={[styles.button, styles.pass, { height }, disabled && styles.off]} onPress={() => onDecide(false)} disabled={disabled} accessibilityRole="button">
        <Icon name="close" size={16} />
        <Text style={styles.passText}>{no}</Text>
      </Pressable>
      <Pressable style={[styles.button, styles.meet, { height, flex: tall ? 1.4 : 1 }, disabled && styles.off]} onPress={() => onDecide(true)} disabled={disabled} accessibilityRole="button">
        <Icon name="check" size={16} color={palette.surface} />
        <Text style={styles.meetText}>{yes}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  button: { flex: 1, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  pass: { borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff" },
  passText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  meet: { backgroundColor: palette.accent },
  meetText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  off: { opacity: 0.5 },
});
