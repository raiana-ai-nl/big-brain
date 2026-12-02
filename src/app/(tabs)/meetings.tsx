import { Link, router } from "expo-router";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarSpace } from "@/features/home/TabBar";
import { createMeeting, useMeetings, type Meeting } from "@/features/meeting/meeting-store";
import { fonts, palette } from "@/features/onboarding/theme";

const STATUS: Record<Meeting["status"], string> = {
  ready: "Not recorded",
  recording: "Recording",
  transcribing: "Transcribing",
  done: "Transcript saved",
};

const minutes = (m: Meeting) => {
  const ms = m.chunks.length > 0 ? m.chunks.reduce((sum, c) => sum + c.durationMs, 0) : (m.durationMs ?? 0);
  return ms > 0 ? ` · ${Math.max(1, Math.round(ms / 60_000))} min` : "";
};

// The top topics when they are known, otherwise the start of the transcript.
const preview = (m: Meeting) =>
  (m.topics?.length ? m.topics.slice(0, 3).map((t) => t.name).join(" · ") : null) ??
  [...m.chunks]
    .sort((a, b) => a.index - b.index)
    .map((c) => c.text)
    .find(Boolean) ?? null;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// The meetings this phone recorded or joined, newest first, with a button to start a new one.
export default function Meetings() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const meetings = useMeetings();

  function onNewMeeting() {
    try {
      const meeting = createMeeting();
      router.push({ pathname: "/meeting/[id]", params: { id: meeting.id } });
    } catch (error) {
      Alert.alert("Could not create the meeting", message(error));
    }
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Meetings</Text>
        <Pressable onPress={onNewMeeting} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>New meeting</Text>
        </Pressable>
      </View>
      <FlatList
        data={meetings}
        keyExtractor={(m) => m.id}
        contentContainerStyle={[styles.list, { paddingBottom: tabBarSpace }]}
        ListEmptyComponent={<Text style={styles.muted}>No meetings yet.</Text>}
        renderItem={({ item }) => {
          const text = preview(item);
          return (
            <Link href={{ pathname: "/meeting/[id]", params: { id: item.id } }} asChild>
              <Pressable style={styles.row} accessibilityRole="button">
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.meta}>
                  {item.organiser ? `Joined · organised by ${item.organiser.name ?? "someone else"}` : STATUS[item.status]}
                  {minutes(item)}
                </Text>
                {text && (
                  <Text style={styles.muted} numberOfLines={2}>
                    {text}
                  </Text>
                )}
              </Pressable>
            </Link>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 8, paddingHorizontal: 24, backgroundColor: palette.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 26, color: palette.ink },
  button: { borderWidth: 1, borderColor: palette.ink, backgroundColor: palette.ink, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.surface },
  list: { gap: 10, paddingTop: 12 },
  row: { gap: 4, borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 12 },
  rowTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  meta: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  muted: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
});
