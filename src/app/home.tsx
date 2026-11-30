import { Link, Redirect, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { signOut } from "@/features/auth/sign-out";
import { joinBigBrain } from "@/features/big-brain/device";
import { syncGraph } from "@/features/big-brain/sync";
import { loadDashboardGraph, type DashboardGraph, type NodeKind } from "@/features/dashboard/load-graph";
import { KIND_COLORS, ProfileGraph } from "@/features/dashboard/ProfileGraph";
import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";
import { useAuthSession } from "@/lib/useAuthSession";

const LOGIN_ROUTE = "/login";
const IMPORT_PDF_ROUTE = "/import-pdf";
const KIND_NAMES: Record<NodeKind, string> = {
  person: "You",
  company: "Company",
  school: "School",
  skill: "Skill",
  certification: "Certification",
  award: "Award",
  publication: "Publication",
  language: "Language",
};

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export default function Home() {
  const fontsLoaded = useOnboardingFonts();
  const { user, isLoading } = useAuthSession();
  // undefined while loading; null when no graph was created on this phone yet.
  const [graph, setGraph] = useState<DashboardGraph | null | undefined>(undefined);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);

  // Reload whenever the screen comes back into view, e.g. after creating the graph.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadDashboardGraph()
        .then((loaded) => active && setGraph(loaded))
        .catch((error) => active && Alert.alert("Could not load your graph", message(error)));
      return () => {
        active = false;
      };
    }, []),
  );

  async function onJoin() {
    if (!graph) return;
    setJoining(true);
    try {
      // Register this phone for the person, then push the graph. Both are safe to repeat.
      const device = await joinBigBrain(graph.personId);
      const { stats } = await syncGraph(device.id);
      setJoined(true);
      const known = stats.nodesMerged + stats.nodesUnchanged;
      Alert.alert(
        "Joined Big Brain",
        `This phone is registered as "${device.name}".\nGraph synced: ${stats.nodesCreated} new, ${known} already in Big Brain.`,
      );
    } catch (error) {
      Alert.alert("Could not join or sync", message(error));
    } finally {
      setJoining(false);
    }
  }

  if (isLoading || !fontsLoaded || graph === undefined) return <View style={styles.screen} />;
  if (!user) return <Redirect href={LOGIN_ROUTE} />;

  // Step one: no graph yet, so the only thing to do is create it.
  if (!graph) {
    return (
      <View style={[styles.screen, styles.centred]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.title}>{`You're in, ${user.displayName ?? "friend"}`}</Text>
        <Text style={styles.note}>Start by creating your graph from your LinkedIn profile.</Text>
        <Link href={IMPORT_PDF_ROUTE} asChild>
          <Pressable style={styles.button} accessibilityRole="button">
            <Text style={styles.buttonText}>Create your graph</Text>
          </Pressable>
        </Link>
        <Pressable onPress={signOut} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Sign out</Text>
        </Pressable>
      </View>
    );
  }

  const selected = graph.nodes.find((node) => node.id === selectedId) ?? null;
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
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
          <Text style={styles.cardLine}>{graph.nodes.length - 1} things connected to you.</Text>
        )}
      </View>

      <View style={styles.actions}>
        <Pressable onPress={onJoin} disabled={joining} style={[styles.button, styles.primary]} accessibilityRole="button">
          <Text style={[styles.buttonText, styles.primaryText]}>
            {joining ? "Joining and syncing…" : joined ? "Sync again" : "Join Big Brain"}
          </Text>
        </Pressable>
        <View style={styles.row}>
          <Link href={IMPORT_PDF_ROUTE} asChild>
            <Pressable style={styles.button} accessibilityRole="button">
              <Text style={styles.buttonText}>Import again</Text>
            </Pressable>
          </Link>
          <Pressable onPress={signOut} style={styles.button} accessibilityRole="button">
            <Text style={styles.buttonText}>Sign out</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 8, paddingHorizontal: 24, paddingTop: 72, paddingBottom: 32, backgroundColor: palette.surface },
  centred: { alignItems: "center", justifyContent: "center", gap: 12, paddingTop: 24 },
  title: { fontFamily: fonts.display, fontSize: 26, color: palette.ink, textAlign: "center" },
  note: { fontFamily: fonts.body, fontSize: 14, color: palette.muted, textAlign: "center" },
  card: { minHeight: 96, gap: 2, borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 12 },
  kind: { fontFamily: fonts.mono, fontSize: 11 },
  cardTitle: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  cardLine: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  actions: { marginTop: "auto", gap: 10 },
  row: { flexDirection: "row", justifyContent: "center", gap: 10 },
  button: { alignItems: "center", borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink },
  primary: { backgroundColor: palette.ink, borderColor: palette.ink },
  primaryText: { color: palette.surface },
});
