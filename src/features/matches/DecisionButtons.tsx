import { useState } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

type DecisionButtonsProps = {
  onDecide: (accept: boolean) => void;
  disabled?: boolean;
  tall?: boolean;
  no?: string;
  yes?: string;
  // The answer already given. That button is switched off and shown as chosen; the other one stays, to change your mind.
  chosen?: "yes" | "no";
  // What the yes button says once it is the chosen answer, e.g. "You're going".
  yesChosen?: string;
};

type ButtonProps = { label: string; onPress: () => void; off: boolean; chosen: boolean; style: StyleProp<ViewStyle>; children: React.ReactNode };

// One of the two buttons. It reacts to a finger (pressed) and to a pointer over it (hover, on iPad and the web).
function Button({ label, onPress, off, chosen, style, children }: ButtonProps) {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [style, !off && hovered && styles.hovered, !off && pressed && styles.pressed, off && (chosen ? styles.chosen : styles.off)]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, selected: chosen }}
    >
      {children}
    </Pressable>
  );
}

// Pass and Meet (or other labels for the same no and yes). A pass on a match is final: the server never lets it turn into a yes.
export function DecisionButtons({ onDecide, disabled = false, tall = false, no = "Pass", yes = "Meet", chosen, yesChosen }: DecisionButtonsProps) {
  const height = tall ? 50 : 42;
  const yesLabel = chosen === "yes" ? (yesChosen ?? yes) : yes;
  return (
    <View style={styles.row}>
      <Button label={no} onPress={() => onDecide(false)} off={disabled || chosen === "no"} chosen={chosen === "no"} style={[styles.button, styles.pass, { height }]}>
        <Icon name="close" size={16} />
        <Text style={styles.passText}>{no}</Text>
      </Button>
      <Button label={yesLabel} onPress={() => onDecide(true)} off={disabled || chosen === "yes"} chosen={chosen === "yes"} style={[styles.button, styles.meet, { height, flex: tall ? 1.4 : 1 }]}>
        <Icon name="check" size={16} color={palette.surface} />
        <Text style={styles.meetText}>{yesLabel}</Text>
      </Button>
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
  hovered: { opacity: 0.88 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
  // Waiting for something else: can't be pressed right now.
  off: { opacity: 0.5 },
  // The answer already given: still clearly readable, but not a button any more.
  chosen: { opacity: 0.6 },
});
