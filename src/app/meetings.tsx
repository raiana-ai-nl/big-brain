import { Link, router, Stack } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { useMeetings, type Meeting } from "@/features/meeting/meeting-store";
import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";

const STATUS: Record<Meeting["status"], string> = {
  ready: "Not recorded",
  recording: "Recording",
  transcribing: "Transcribing",
  done: "Transcript saved",
};

const minutes = (m: Meeting) => {
  const ms = m.chunks.reduce((sum, c) => sum + c.durationMs, 0);
  return ms > 0 ? ` · ${Math.max(1, Math.round(ms / 60_000))} min` : "";
};

// The top topics when they are known, otherwise the start of the transcript.
const preview = (m: Meeting) =>
  (m.topics?.length ? m.topics.slice(0, 3).map((t) => t.name).join(" · ") : null) ??
  [...m.chunks]
    .sort((a, b) => a.index - b.index)
    .map((c) => c.text)
    .find(Boolean) ?? null;

export default function Meetings() {
  useOnboardingFonts();
  const meetings = useMeetings();

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button">
        <Text style={styles.back}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title}>Meetings</Text>
      <FlatList
        data={meetings}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.muted}>No meetings yet.</Text>}
        renderItem={({ item }) => {
          const text = preview(item);
          return (
            <Link href={{ pathname: "/meeting/[id]", params: { id: item.id } }} asChild>
              <Pressable style={styles.row} accessibilityRole="button">
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.meta}>
                  {STATUS[item.status]}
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
  screen: { flex: 1, gap: 8, paddingHorizontal: 24, paddingTop: 64, backgroundColor: palette.surface },
  back: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  title: { fontFamily: fonts.display, fontSize: 26, color: palette.ink },
  list: { gap: 10, paddingVertical: 12 },
  row: { gap: 4, borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 12 },
  rowTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  meta: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  muted: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
});
