import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import type { Meeting } from "@/features/meeting/meeting-store";
import { fonts, palette } from "@/features/onboarding/theme";

const RECORD_RED = "#e0475b";

const STATUS: Record<Meeting["status"], string> = {
  ready: "not recorded",
  recording: "● rec",
  transcribing: "transcribing",
  done: "saved",
};

const minutes = (m: Meeting) => {
  const ms = m.chunks.length > 0 ? m.chunks.reduce((sum, c) => sum + c.durationMs, 0) : (m.durationMs ?? 0);
  return ms > 0 ? ` · ${Math.max(1, Math.round(ms / 60_000))} min` : "";
};

const STARTED = new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" });

// The top topics when they are known, otherwise the start of the transcript.
const preview = (m: Meeting) =>
  (m.topics?.length ? m.topics.slice(0, 3).map((t) => t.name).join(" · ") : null) ??
  [...m.chunks]
    .sort((a, b) => a.index - b.index)
    .map((c) => c.text)
    .find(Boolean) ??
  null;

function MeetingRow({ meeting }: { meeting: Meeting }) {
  const joined = !!meeting.organiser;
  const live = meeting.status === "recording";
  const text = preview(meeting);
  const meta = joined ? `joined · organised by ${meeting.organiser?.name ?? "someone else"}` : `${STARTED.format(new Date(meeting.startedAt ?? meeting.createdAt))}${minutes(meeting)}`;
  return (
    <Link href={{ pathname: "/meeting/[id]", params: { id: meeting.id } }} asChild>
      <Pressable style={styles.row} accessibilityRole="button">
        <View style={[styles.icon, joined ? styles.iconJoined : styles.iconRecorded]}>
          <Icon name={joined ? "qr" : "mic"} size={20} color={joined ? palette.person : RECORD_RED} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>{meeting.title}</Text>
          <Text style={styles.meta}>{meta}</Text>
          {text && <Text style={styles.topics} numberOfLines={1}>{text}</Text>}
        </View>
        <Text style={[styles.tag, joined ? styles.tagJoined : live ? styles.tagLive : meeting.status === "done" ? styles.tagDone : styles.tagQuiet]}>{joined ? "joined" : STATUS[meeting.status]}</Text>
      </Pressable>
    </Link>
  );
}

// The meetings this phone recorded or joined, newest first.
export function MyMeetings({ meetings }: { meetings: Meeting[] }) {
  if (meetings.length === 0) return <Text style={styles.empty}>Nothing recorded yet. Start a new meeting when you talk to someone you want to remember.</Text>;
  return (
    <View>
      {meetings.map((meeting) => (
        <MeetingRow key={meeting.id} meeting={meeting} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  iconRecorded: { backgroundColor: "#fbe3e6" },
  iconJoined: { backgroundColor: "#e8eefb" },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14.5, color: palette.ink },
  meta: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  topics: { fontFamily: fonts.body, fontSize: 12.5, color: palette.inkSoft },
  tag: { fontFamily: fonts.mono, fontSize: 10.5, borderRadius: 999, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 3 },
  tagDone: { color: palette.accent, backgroundColor: palette.accentSoft },
  tagLive: { color: "#ffffff", backgroundColor: RECORD_RED },
  tagQuiet: { color: palette.muted, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed" },
  tagJoined: { color: palette.person, backgroundColor: "#e8eefb" },
  empty: { borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 16, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
});
