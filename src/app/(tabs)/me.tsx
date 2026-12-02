import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { signOut } from "@/features/auth/sign-out";
import type { NodeKind } from "@/features/dashboard/load-graph";
import { KIND_COLORS, ProfileGraph } from "@/features/dashboard/ProfileGraph";
import { useTabBarSpace } from "@/features/home/TabBar";
import { useOwnGraph } from "@/features/home/useOwnGraph";
import { MeetScreen } from "@/features/met/MeetScreen";
import { fonts, palette } from "@/features/onboarding/theme";

const KIND_NAMES: Record<NodeKind, string> = {
  person: "You",
  interest: "Topic",
  target: "Here for",
  company: "Company",
  school: "School",
  skill: "Skill",
  certification: "Certification",
  award: "Award",
  publication: "Publication",
  language: "Language",
};

// Me: your own graph to explore (tap a dot to see what it is), your code for people you meet, and sign out.
export default function Me() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const graph = useOwnGraph();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The code is live only while this tab is open: leaving it stops announcing this phone to others nearby.
  const [open, setOpen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setOpen(true);
      return () => setOpen(false);
    }, []),
  );
  if (!graph) return <View style={styles.screen} />;
  const selected = graph.nodes.find((node) => node.id === selectedId) ?? null;

  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: bottomSpace }]}>
      <Text style={styles.title}>Your graph</Text>
      <Text style={styles.note}>Tap a dot to see what it is.</Text>
      <ProfileGraph nodes={graph.nodes} selectedId={selectedId} onSelect={setSelectedId} />
      <View style={styles.card}>
        {selected ? (
          <>
            <Text style={[styles.kind, { color: KIND_COLORS[selected.kind] }]}>{KIND_NAMES[selected.kind]}</Text>
            <Text style={styles.cardTitle}>{selected.title}</Text>
            {selected.lines.map((line, i) => (
              <Text key={i} style={styles.cardLine}>
                {line}
              </Text>
            ))}
          </>
        ) : (
          <Text style={styles.cardLine}>{`${graph.nodes.length - 1} things connected to you.`}</Text>
        )}
      </View>
      <Text style={[styles.title, styles.section]}>Your code</Text>
      {open && <MeetScreen />}
      <Pressable onPress={signOut} style={styles.signOut} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  content: { paddingHorizontal: 22, gap: 8 },
  title: { fontFamily: fonts.display, fontSize: 30, color: palette.ink },
  note: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  section: { fontSize: 22, marginTop: 20, marginBottom: 6 },
  card: { minHeight: 96, gap: 2, borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 12 },
  kind: { fontFamily: fonts.mono, fontSize: 11 },
  cardTitle: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  cardLine: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  signOut: { alignSelf: "center", marginTop: 16, paddingVertical: 10, paddingHorizontal: 16 },
  signOutText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.muted },
});
