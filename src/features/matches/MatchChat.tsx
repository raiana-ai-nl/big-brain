import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import { useMatchChat, type ChatMessage } from "./useMatchChat";

const MAX_LENGTH = 2000;
const CLOCK = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function Bubble({ message }: { message: ChatMessage }) {
  return (
    <View style={[styles.bubble, message.mine ? styles.mine : styles.theirs]}>
      <Text style={[styles.text, message.mine && styles.mineText]}>{message.text}</Text>
      <Text style={[styles.time, message.mine && styles.mineTime]}>{CLOCK.format(new Date(message.sentAt))}</Text>
    </View>
  );
}

// The chat with a match you both said yes to: where the two of you agree where and when to meet.
export function MatchChat({ matchId, name }: { matchId: string; name: string }) {
  const { messages, sending, error, send } = useMatchChat(matchId, true);
  const [draft, setDraft] = useState("");
  const canSend = draft.trim().length > 0 && !sending;

  const onSend = async () => {
    if (await send(draft)) setDraft("");
  };

  return (
    <View style={styles.chat}>
      <Text style={styles.title}>{`Chat with ${name}`}</Text>
      {messages.length === 0 ? (
        <Text style={styles.empty}>Say hello and agree where to meet.</Text>
      ) : (
        <View style={styles.list}>
          {messages.map((message) => (
            <Bubble key={message.id} message={message} />
          ))}
        </View>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Write a message"
          placeholderTextColor={palette.muted}
          maxLength={MAX_LENGTH}
          multiline
          accessibilityLabel="Message"
        />
        <Pressable
          style={[styles.send, !canSend && styles.sendOff]}
          onPress={onSend}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Send message"
        >
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chat: { gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.line, paddingTop: 16 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  empty: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: palette.muted },
  list: { gap: 6 },
  bubble: { maxWidth: "82%", borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, gap: 2 },
  mine: { alignSelf: "flex-end", backgroundColor: palette.ink },
  theirs: { alignSelf: "flex-start", backgroundColor: "#f1f3f7" },
  text: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: palette.ink },
  mineText: { color: palette.surface },
  time: { fontFamily: fonts.mono, fontSize: 10, color: palette.muted, alignSelf: "flex-end" },
  mineTime: { color: palette.line },
  error: { fontFamily: fonts.body, fontSize: 13, color: palette.school },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1, minHeight: 42, maxHeight: 120, borderWidth: 1, borderColor: palette.line, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.body, fontSize: 14.5, color: palette.ink },
  send: { height: 42, justifyContent: "center", borderRadius: 14, paddingHorizontal: 16, backgroundColor: palette.ink },
  sendOff: { opacity: 0.35 },
  sendText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
});
