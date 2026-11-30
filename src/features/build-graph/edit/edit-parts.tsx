import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import { TextField } from "../ui";

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {hint && <Text style={styles.sectionHint}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

export function LabeledField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.labeled}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

export function ItemList({ children }: { children: ReactNode }) {
  return <View style={styles.list}>{children}</View>;
}

export function ItemRow({ title, detail, last, onRemove }: { title: string; detail: string | null; last: boolean; onRemove: () => void }) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {detail && <Text style={styles.rowDetail}>{detail}</Text>}
      </View>
      <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${title}`}>
        <Text style={styles.rowRemove}>Remove</Text>
      </Pressable>
    </View>
  );
}

type TagProps = { label: string; selected?: boolean; removable?: boolean; onPress: () => void };

export function Tag({ label, selected = false, removable = false, onPress }: TagProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tag, selected && styles.tagSelected]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={removable ? `Remove ${label}` : label}
    >
      <Text style={[styles.tagText, selected && styles.tagTextSelected]}>{label}</Text>
      {removable && <Text style={styles.tagRemove}>×</Text>}
    </Pressable>
  );
}

export function TagRow({ children }: { children: ReactNode }) {
  return <View style={styles.tagRow}>{children}</View>;
}

export function AddField({ placeholder, editable = true, onAdd }: { placeholder: string; editable?: boolean; onAdd: (value: string) => void }) {
  const [value, setValue] = useState("");
  const submit = () => {
    onAdd(value);
    setValue("");
  };
  return (
    <TextField
      value={value}
      onChangeText={setValue}
      placeholder={placeholder}
      editable={editable}
      autoCorrect={false}
      returnKeyType="done"
      onSubmitEditing={submit}
      submitBehavior="submit"
    />
  );
}

type AddPairProps = { first: string; second: string; addLabel: string; onAdd: (first: string, second: string) => void };

export function AddPairForm({ first, second, addLabel, onAdd }: AddPairProps) {
  const [firstValue, setFirstValue] = useState("");
  const [secondValue, setSecondValue] = useState("");
  const ready = Boolean(firstValue.trim());
  const submit = () => {
    if (!ready) return;
    onAdd(firstValue, secondValue);
    setFirstValue("");
    setSecondValue("");
  };
  return (
    <View style={styles.pair}>
      <TextField value={firstValue} onChangeText={setFirstValue} placeholder={first} autoCorrect={false} returnKeyType="next" />
      <TextField value={secondValue} onChangeText={setSecondValue} placeholder={second} autoCorrect={false} returnKeyType="done" onSubmitEditing={submit} />
      <Pressable onPress={submit} disabled={!ready} style={[styles.addButton, !ready && styles.addButtonOff]} accessibilityRole="button">
        <Text style={styles.addButtonText}>{addLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 28, gap: 10 },
  sectionHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  sectionTitle: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  sectionHint: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  labeled: { gap: 6 },
  label: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  list: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  rowDetail: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  rowRemove: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  tagSelected: { backgroundColor: palette.ink, borderColor: palette.ink },
  tagText: { fontFamily: fonts.body, fontSize: 14, color: palette.ink },
  tagTextSelected: { color: palette.surface },
  tagRemove: { fontFamily: fonts.body, fontSize: 15, lineHeight: 17, color: palette.muted },
  pair: { gap: 8 },
  addButton: { alignSelf: "flex-start", borderWidth: 1, borderColor: palette.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  addButtonOff: { opacity: 0.5 },
  addButtonText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink },
});
