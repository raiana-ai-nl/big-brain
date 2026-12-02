import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import { TextField } from "../ui";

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

const styles = StyleSheet.create({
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
});
