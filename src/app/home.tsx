import { Redirect, Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { deviceId } from "@/features/big-brain/device";
import { watchMatchPushes } from "@/features/big-brain/push";
import { loadDashboardGraph, type DashboardGraph, type NodeKind } from "@/features/dashboard/load-graph";
import { KIND_COLORS, ProfileGraph } from "@/features/dashboard/ProfileGraph";
import { JoinFlow } from "@/features/join/JoinFlow";
import { OfflineScreen } from "@/features/join/OfflineScreen";
import { useBigBrainStatus, type BigBrainStatus } from "@/features/join/useBigBrainStatus";
import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";
import { useAuthSession } from "@/lib/useAuthSession";

const LOGIN_ROUTE = "/login";
const BUILD_GRAPH_ROUTE = "/build-graph";
const DASHBOARD_ROUTE = "/dashboard";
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

const ANON_ID_LENGTH = 6;
const anonIdOf = (uid: string) => `u_${uid.slice(0, ANON_ID_LENGTH).toLowerCase()}`;
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

type Screen = "dashboard" | "joining" | "offline";

const STATUS_TEXT: Record<BigBrainStatus, string> = {
  checking: "Looking for the Big Brain…",
  online: "Big Brain online",
  offline: "Big Brain offline · join the event Wi-Fi",
};

function StatusLine({ status }: { status: BigBrainStatus }) {
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <View style={[styles.statusDot, status === "online" && styles.statusDotOnline]} />
      <Text style={styles.statusText}>{STATUS_TEXT[status]}</Text>
    </View>
  );
}

export default function Home() {
  const fontsLoaded = useOnboardingFonts();
  const { user, isLoading } = useAuthSession();
  // undefined while loading; null when no graph was created on this phone yet.
  const [graph, setGraph] = useState<DashboardGraph | null | undefined>(undefined);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [view, setView] = useState<Screen>("dashboard");
  const [checking, setChecking] = useState(false);
  const { status, checkNow } = useBigBrainStatus();
  const router = useRouter();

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

  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    let stop: (() => void) | undefined;
    let active = true;
    deviceId()
      .then((id) => {
        if (active) stop = watchMatchPushes(id);
      })
      .catch(() => {});
    return () => {
      active = false;
      stop?.();
    };
  }, [uid]);

  const closeJoin = (synced: boolean) => {
    setView("dashboard");
    if (synced) setJoined(true);
  };

  const startJoin = async () => {
    setChecking(true);
    const reachable = await checkNow();
    setChecking(false);
    setView(reachable ? "joining" : "offline");
  };

  if (isLoading || !fontsLoaded || graph === undefined) return <View style={styles.screen} />;
  if (!user) return <Redirect href={LOGIN_ROUTE} />;

  // No graph on this phone yet: the onboarding builds it first.
  if (!graph) return <Redirect href={BUILD_GRAPH_ROUTE} />;

  if (view === "joining") {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ headerShown: false }} />
        <JoinFlow graph={graph} anonId={anonIdOf(user.uid)} onClose={closeJoin} />
      </View>
    );
  }

  if (view === "offline") {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ headerShown: false }} />
        <OfflineScreen retrying={checking} onRetry={startJoin} onDashboard={() => {
            setView("dashboard");
            router.push(DASHBOARD_ROUTE);
          }} />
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
        <StatusLine status={status} />
        <Pressable onPress={startJoin} disabled={checking} style={[styles.button, styles.primary]} accessibilityRole="button">
          <Text style={[styles.buttonText, styles.primaryText]}>{checking ? "Checking…" : joined ? "Sync again" : "Join Big Brain"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 8, paddingHorizontal: 24, paddingTop: 72, paddingBottom: 32, backgroundColor: palette.surface },
  title: { fontFamily: fonts.display, fontSize: 26, color: palette.ink, textAlign: "center" },
  note: { fontFamily: fonts.body, fontSize: 14, color: palette.muted, textAlign: "center" },
  card: { minHeight: 96, gap: 2, borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 12 },
  kind: { fontFamily: fonts.mono, fontSize: 11 },
  cardTitle: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  cardLine: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  actions: { marginTop: "auto", gap: 10 },
  button: { alignItems: "center", borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink },
  primary: { backgroundColor: palette.ink, borderColor: palette.ink },
  primaryText: { color: palette.surface },
  status: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.muted },
  statusDotOnline: { backgroundColor: palette.accent },
  statusText: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
});
