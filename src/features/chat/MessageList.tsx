import { StyleSheet, Text, View } from "react-native";

import { dayLabel } from "@/features/matches/match-format";
import { fonts, palette } from "@/features/onboarding/theme";

import type { ChatMessage } from "@/features/matches/useMatchChat";

const GROUP_GAP_MS = 5 * 60_000;
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const TIME_GAP = "\u2003\u2003";

type Row = { message: ChatMessage; day: string | null; first: boolean; last: boolean };

function sameGroup(a: ChatMessage | undefined, b: ChatMessage | undefined): boolean {
  if (!a || !b || a.mine !== b.mine) return false;
  return Math.abs(new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()) < GROUP_GAP_MS;
}

function rows(messages: ChatMessage[]): Row[] {
  return messages.map((message, i) => {
    const before = messages[i - 1];
    const after = messages[i + 1];
    const day = dayLabel(message.sentAt);
    const newDay = !before || dayLabel(before.sentAt) !== day;
    return {
      message,
      day: newDay ? day : null,
      first: newDay || !sameGroup(before, message),
      last: !sameGroup(message, after) || (after !== undefined && dayLabel(after.sentAt) !== day),
    };
  });
}

function Avatar({ initials, mine, hidden }: { initials: string; mine: boolean; hidden: boolean }) {
  return (
    <View style={[styles.avatar, mine ? styles.avatarMine : styles.avatarTheirs, hidden && styles.hidden]}>
      <Text style={styles.avatarText}>{initials}</Text>
    </View>
  );
}

// The time sits in the bubble's bottom corner. An invisible copy at the end of the text keeps room for it on the last line.
function Bubble({ message, last }: { message: ChatMessage; last: boolean }) {
  const mine = message.mine;
  const time = TIME.format(new Date(message.sentAt));
  return (
    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs, last && (mine ? styles.tailMine : styles.tailTheirs)]}>
      <Text style={[styles.text, mine && styles.textMine]}>
        {message.text}
        <Text style={styles.room}>{`${TIME_GAP}${time}`}</Text>
      </Text>
      <Text style={[styles.time, mine && styles.timeMine]}>{time}</Text>
    </View>
  );
}

type Props = { messages: ChatMessage[]; myInitials: string; theirInitials: string };

// Their messages on the left, yours on the right. Each group of messages shows the sender's avatar once, on its last message.
export function MessageList({ messages, myInitials, theirInitials }: Props) {
  return (
    <View style={styles.list}>
      {rows(messages).map(({ message, day, first, last }) => (
        <View key={message.id}>
          {day && <Text style={styles.day}>{day}</Text>}
          <View style={[styles.row, message.mine && styles.rowMine, first && styles.groupStart]}>
            {!message.mine && <Avatar initials={theirInitials} mine={false} hidden={!last} />}
            <Bubble message={message} last={last} />
            {message.mine && <Avatar initials={myInitials} mine hidden={!last} />}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 4 },
  day: { alignSelf: "center", fontFamily: fonts.mono, fontSize: 11, color: palette.muted, backgroundColor: "#f1f3f7", borderRadius: 999, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 3, marginTop: 4, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  rowMine: { justifyContent: "flex-end" },
  groupStart: { marginTop: 8 },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  avatarMine: { backgroundColor: palette.person },
  avatarTheirs: { backgroundColor: palette.inkSoft },
  hidden: { opacity: 0 },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 10.5, color: palette.surface },
  bubble: { maxWidth: "80%", borderRadius: 16, paddingLeft: 11, paddingRight: 10, paddingTop: 7, paddingBottom: 7 },
  bubbleMine: { backgroundColor: palette.person },
  bubbleTheirs: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line },
  tailMine: { borderBottomRightRadius: 5 },
  tailTheirs: { borderBottomLeftRadius: 5 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: palette.ink },
  room: { fontFamily: fonts.mono, fontSize: 10, color: "transparent" },
  textMine: { color: palette.surface },
  time: { position: "absolute", right: 10, bottom: 6, fontFamily: fonts.mono, fontSize: 10, color: palette.muted },
  timeMine: { color: "rgba(255, 255, 255, 0.78)" },
});
