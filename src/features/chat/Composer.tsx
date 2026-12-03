import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { SuggestButton } from "@/features/assistant";
import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

const MAX_LENGTH = 2000;

// A suggestion the person can ask for, written into the field for them to edit and send.
type Suggestion = { label: string; running: boolean; onSuggest: () => Promise<string | null> };

type Props = { placeholder: string; bottom: number; sending: boolean; suggestion?: Suggestion; onSend: (text: string) => Promise<boolean> };

// The message field and the send button at the bottom of a chat.
export function Composer({ placeholder, bottom, sending, suggestion, onSend }: Props) {
  const [text, setText] = useState("");
  const blocked = text.trim() === "" || sending;
  const send = async () => {
    if (blocked) return;
    if (await onSend(text)) setText("");
  };

  const suggest = async () => {
    const suggested = await suggestion?.onSuggest();
    if (suggested) setText(suggested);
  };

  return (
    <View style={[styles.bar, { paddingBottom: bottom + 10 }]}>
      {suggestion && <SuggestButton label={suggestion.label} running={suggestion.running} onPress={suggest} />}
      <View style={styles.row}>
        <TextInput
          style={styles.field}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={palette.muted}
          multiline
          maxLength={MAX_LENGTH}
          accessibilityLabel="Message"
        />
        <Pressable onPress={send} disabled={blocked} style={[styles.send, blocked && styles.off]} accessibilityRole="button" accessibilityLabel="Send">
          <Icon name="send" size={20} color={palette.surface} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { gap: 8, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.line, backgroundColor: "rgba(251, 251, 253, 0.96)" },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  field: { flex: 1, minHeight: 40, maxHeight: 120, borderRadius: 20, backgroundColor: "#f1f3f7", paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, fontFamily: fonts.body, fontSize: 15, color: palette.ink },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.person, alignItems: "center", justifyContent: "center" },
  off: { opacity: 0.4 },
});
