import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

type Props = { label: string; running: boolean; onPress: () => void };

const RUNNING_LABEL = "Writing on your phone…";

// The button for anything the on-device assistant can write or suggest, with its own loading state.
export function SuggestButton({ label, running, onPress }: Props) {
  return (
    <Pressable onPress={onPress} disabled={running} style={[styles.button, running && styles.busy]} accessibilityRole="button" accessibilityState={{ busy: running }}>
      {running ? <ActivityIndicator size="small" color={palette.person} /> : <Icon name="sparkle" size={16} color={palette.person} />}
      <Text style={styles.label}>{running ? RUNNING_LABEL : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff", borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  busy: { opacity: 0.8 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.person },
});
