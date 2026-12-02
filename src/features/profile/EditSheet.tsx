import { useState } from "react";
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoalsPicker, SkillsPicker, TopicsPicker } from "@/features/build-graph/edit/pickers";
import { PrimaryButton } from "@/features/build-graph/ui";
import { fonts, palette } from "@/features/onboarding/theme";
import type { EditableList } from "@/linkedin/my-profile";

const COPY: Record<EditableList, { title: string; lead: string }> = {
  skills: { title: "Skills", lead: "Remove any you don't want, or add your own." },
  interests: { title: "Interests", lead: "What you'd like to talk about. Your matches use this." },
  goals: { title: "Looking for", lead: "Pick as many as you like. Your matches use this too." },
};

type EditSheetProps = {
  list: EditableList | null;
  items: string[];
  skills: string[];
  onCancel: () => void;
  onSave: (list: EditableList, items: string[]) => Promise<void>;
};

function Picker({ list, items, skills, onChange }: { list: EditableList; items: string[]; skills: string[]; onChange: (items: string[]) => void }) {
  if (list === "skills") return <SkillsPicker items={items} onChange={onChange} />;
  if (list === "interests") return <TopicsPicker items={items} skills={skills} onChange={onChange} />;
  return <GoalsPicker items={items} onChange={onChange} />;
}

function SheetBody({ list, items, skills, onCancel, onSave }: EditSheetProps & { list: EditableList }) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(items);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    await onSave(list, draft);
    setSaving(false);
  };
  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.grab} />
      <View style={styles.head}>
        <Text style={styles.title}>{COPY[list].title}</Text>
        <Pressable onPress={onCancel} hitSlop={10} accessibilityRole="button">
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
      </View>
      <Text style={styles.lead}>{COPY[list].lead}</Text>
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <Picker list={list} items={draft} skills={skills} onChange={setDraft} />
      </ScrollView>
      <PrimaryButton label="Save" onPress={save} busy={saving} />
    </View>
  );
}

// A bottom sheet to change one of the three lists people own: skills, interests or what they're looking for.
export function EditSheet(props: EditSheetProps) {
  const { list, onCancel } = props;
  return (
    <Modal visible={list !== null} transparent animationType="slide" onRequestClose={onCancel}>
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Pressable style={styles.veil} onPress={onCancel} accessibilityLabel="Close" />
        {list && <SheetBody key={list} {...props} list={list} />}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  veil: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(18, 24, 38, 0.32)" },
  sheet: {
    maxHeight: "82%",
    backgroundColor: palette.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    gap: 10,
  },
  grab: { alignSelf: "center", width: 38, height: 5, borderRadius: 3, backgroundColor: palette.line },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 6 },
  title: { fontFamily: fonts.display, fontSize: 22, color: palette.ink },
  cancel: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.muted },
  lead: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted },
  scroll: { flexGrow: 0, marginBottom: 6 },
});
