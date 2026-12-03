import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { useMeetings, type Meeting } from "@/features/meeting/meeting-store";
import { fonts, palette } from "@/features/onboarding/theme";
import { nameKey } from "@/linkedin/profile-graph";

import type { Connection } from "./connections";

const MEETING_ROUTE = "/meeting/[id]";
const RECORD_RED = "#e0475b";
const WHEN = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// The people in a meeting besides this phone's person: whoever joined the one you recorded, or who organised the one you joined.
const peopleIn = (meeting: Meeting) => [...(meeting.participants ?? []), ...(meeting.organiser ? [meeting.organiser] : [])];

// Matched on their Braive id, or on their name for a meeting whose people came without one.
function wasIn(meeting: Meeting, connection: Connection): boolean {
  const name = nameKey(connection.name);
  return peopleIn(meeting).some((person) => person.personId === connection.id || (name !== null && nameKey(person.name) === name));
}

// The meetings you had with this person, recorded or joined, each a link to its page with the transcript.
export function MeetingsTogether({ connection }: { connection: Connection }) {
  const router = useRouter();
  const meetings = useMeetings().filter((meeting) => wasIn(meeting, connection));
  if (meetings.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.title}>Meetings together</Text>
      <View style={styles.card}>
        {meetings.map((meeting, i) => {
          const joined = !!meeting.organiser;
          return (
            <Pressable
              key={meeting.id}
              style={[styles.row, i > 0 && styles.rowLine]}
              onPress={() => router.push({ pathname: MEETING_ROUTE, params: { id: meeting.id } })}
              accessibilityRole="link"
            >
              <Icon name={joined ? "qr" : "mic"} size={18} color={joined ? palette.person : RECORD_RED} />
              <View style={styles.text}>
                <Text style={styles.name} numberOfLines={1}>
                  {meeting.title}
                </Text>
                <Text style={styles.when}>{`${joined ? "joined" : "recorded"} · ${WHEN.format(new Date(meeting.startedAt ?? meeting.createdAt))}`}</Text>
              </View>
              <Text style={styles.open}>Open</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18, marginHorizontal: 22 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink, marginBottom: 6 },
  card: { borderRadius: 16, borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, paddingHorizontal: 14 },
  rowLine: { borderTopWidth: 1, borderTopColor: palette.line },
  text: { flex: 1 },
  name: { fontFamily: fonts.body, fontSize: 13.5, color: palette.ink },
  when: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.muted },
  open: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: palette.person },
});
