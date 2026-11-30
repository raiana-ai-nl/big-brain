import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

const STEP_COUNT = 3;

export function StepHeader({ step, label }: { step: number; label: string }) {
  return (
    <View style={styles.stepHeader}>
      <View style={styles.dots}>
        {Array.from({ length: STEP_COUNT }, (_, index) => (
          <View key={index} style={[styles.dot, index < step && styles.dotDone]} />
        ))}
      </View>
      <Text style={styles.stepLabel}>{`STEP ${step} OF ${STEP_COUNT} · ${label}`}</Text>
    </View>
  );
}

export function Title({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Lead({ children }: { children: string }) {
  return <Text style={styles.lead}>{children}</Text>;
}

export function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

type ButtonProps = { label: string; onPress: () => void; busy?: boolean; disabled?: boolean };

export function PrimaryButton({ label, onPress, busy = false, disabled = false }: ButtonProps) {
  const inactive = busy || disabled;
  return (
    <Pressable style={[styles.primary, inactive && styles.inactive]} onPress={onPress} disabled={inactive} accessibilityRole="button">
      {busy ? <ActivityIndicator color={palette.surface} /> : <Text style={styles.primaryText}>{label}</Text>}
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, disabled = false }: ButtonProps) {
  return (
    <Pressable style={[styles.secondary, disabled && styles.inactive]} onPress={onPress} disabled={disabled} accessibilityRole="button">
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export function TextField(props: TextInputProps) {
  return <TextInput placeholderTextColor={palette.muted} style={[styles.field, props.multiline && styles.fieldMultiline]} {...props} />;
}

type ChipProps = {
  label: string;
  selected?: boolean;
  color?: string;
  onPress?: () => void;
  onRemove?: () => void;
};

export function Chip({ label, selected = false, color = palette.ink, onPress, onRemove }: ChipProps) {
  return (
    <Pressable
      onPress={onPress ?? onRemove}
      style={[styles.chip, selected && { backgroundColor: color, borderColor: color }]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={onRemove ? `Remove ${label}` : label}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
      {onRemove && <Text style={styles.chipRemove}>×</Text>}
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

export function Notice({ strong, body }: { strong: string; body: string }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>
        <Text style={styles.noticeStrong}>{strong} </Text>
        {body}
      </Text>
    </View>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  stepHeader: { gap: 8 },
  dots: { flexDirection: "row", gap: 4 },
  dot: { flex: 1, height: 3, borderRadius: 2, backgroundColor: palette.line },
  dotDone: { backgroundColor: palette.ink },
  stepLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.8, color: palette.muted },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.5, color: palette.ink, marginTop: 18 },
  lead: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: palette.muted, marginTop: 8 },
  sectionTitle: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 0.8, color: palette.muted, marginTop: 22, marginBottom: 8 },
  primary: { height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: palette.ink },
  primaryText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.surface },
  secondary: { height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: palette.line },
  secondaryText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink },
  inactive: { opacity: 0.5 },
  field: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 15,
    color: palette.ink,
    backgroundColor: palette.surface,
  },
  fieldMultiline: { minHeight: 70, textAlignVertical: "top" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: palette.surface,
  },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.ink },
  chipTextSelected: { color: palette.surface },
  chipRemove: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 16, color: palette.muted },
  notice: { borderWidth: 1, borderColor: palette.accent, backgroundColor: palette.accentSoft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  noticeText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.ink },
  noticeStrong: { fontFamily: fonts.bodySemibold },
  error: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.school },
});
