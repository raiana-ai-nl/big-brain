import { Fragment, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

const STEPS = ["Add PDF", "Edit", "Confirm"];
const DONE_MARK = "\u2713";

type StepState = "done" | "current" | "next";

function stepState(index: number, current: number): StepState {
  if (index + 1 < current) return "done";
  return index + 1 === current ? "current" : "next";
}

function StepDot({ label, number, state }: { label: string; number: number; state: StepState }) {
  return (
    <View style={styles.stepItem}>
      <View style={[styles.stepCircle, styles[`circle_${state}`]]}>
        <Text style={[styles.stepNumber, state === "next" && styles.stepNumberNext]}>{state === "done" ? DONE_MARK : number}</Text>
      </View>
      <Text style={[styles.stepName, state === "current" && styles.stepNameCurrent]}>{label}</Text>
    </View>
  );
}

export function StepHeader({ step }: { step: number }) {
  return (
    <View style={styles.stepper} accessibilityRole="progressbar" accessibilityLabel={`Step ${step} of ${STEPS.length}: ${STEPS[step - 1]}`}>
      {STEPS.map((label, index) => (
        <Fragment key={label}>
          {index > 0 && <View style={[styles.connector, index < step && styles.connectorDone]} />}
          <StepDot label={label} number={index + 1} state={stepState(index, step)} />
        </Fragment>
      ))}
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
  stepper: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepCircle: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  circle_done: { backgroundColor: palette.accent },
  circle_current: { backgroundColor: palette.ink },
  circle_next: { borderWidth: 1, borderColor: palette.line },
  stepNumber: { fontFamily: fonts.mono, fontSize: 11, color: palette.surface },
  stepNumberNext: { color: palette.muted },
  stepName: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.muted },
  stepNameCurrent: { color: palette.ink },
  connector: { flex: 1, height: 1, backgroundColor: palette.line },
  connectorDone: { backgroundColor: palette.accent },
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
