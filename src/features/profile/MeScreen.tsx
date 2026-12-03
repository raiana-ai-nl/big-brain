import { BlurView } from "expo-blur";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { signOut } from "@/features/auth/sign-out";
import { NoGraphCard } from "@/features/build-graph/NoGraphCard";
import { clustersOf } from "@/features/dashboard/graph-clusters";
import type { NodeKind } from "@/features/dashboard/load-graph";
import { ProfileGraph } from "@/features/dashboard/ProfileGraph";
import { useTabBarSpace } from "@/features/home/TabBar";
import { MeetScreen } from "@/features/met/MeetScreen";
import { fonts, palette } from "@/features/onboarding/theme";
import type { EditableList } from "@/linkedin/my-profile";
import { useAuthSession } from "@/lib/useAuthSession";

import { EditSheet } from "./EditSheet";
import { GraphFilters, WholeGraphButton } from "./GraphFilters";
import { LinkedInFacts } from "./LinkedInFacts";
import { ListBlock, MeHeader, pdfDate, SelectedNode, UploadPdfButton } from "./MeParts";
import { SyncBanner } from "./SyncBanner";
import { readNewPdf, savedOnPhone, saveListChange, type Notice } from "./profile-changes";
import { Toast } from "./Toast";
import { useMyProfile } from "./useMyProfile";

const GRAPH_HEIGHT = 300;
const SHOWN_ROLES = 3;
const PDF_KEPT = "Read your new LinkedIn PDF. Your interests and what you're looking for stay the same. ";
const SAVE_FAILED: Notice = { title: "Couldn't save", body: "Your graph on this phone didn't change. Try again.", tone: "problem" };

const LISTS: { list: EditableList; title: string; color: string; empty: string }[] = [
  { list: "skills", title: "Skills", color: palette.skill, empty: "No skills yet." },
  { list: "interests", title: "Interests", color: palette.interest, empty: "Pick the topics you'd like to talk about." },
  { list: "goals", title: "Looking for", color: palette.inkSoft, empty: "Tell your matches what you're here for." },
];

// The code is live only while this tab is open: leaving it stops announcing this phone to others nearby.
function useTabOpen(): boolean {
  const [open, setOpen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setOpen(true);
      return () => setOpen(false);
    }, []),
  );
  return open;
}

// Me without a graph (skipped in onboarding): what is missing, a way to add the LinkedIn PDF, and sign out.
function NoGraphMe({ top, bottom }: { top: number; bottom: number }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}>
      <MeHeader name={null} headline={null} />
      <NoGraphCard />
      <Pressable onPress={signOut} style={styles.signOut} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

// Me: your graph, a new LinkedIn PDF, the three lists you can change, what came from LinkedIn, your code and sign out.
export function MeScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const open = useTabOpen();
  const { user } = useAuthSession();
  const { profile, graph, reload } = useMyProfile();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<NodeKind | null>(null);
  const [editing, setEditing] = useState<EditableList | null>(null);
  const [reading, setReading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  if (profile === null) return <NoGraphMe top={insets.top + 16} bottom={bottomSpace} />;
  if (!profile || !graph) return <View style={styles.screen} />;
  const selected = graph.nodes.find((node) => node.id === selectedId) ?? null;
  const clusters = clustersOf(graph.nodes);
  const focused = clusters.find((cluster) => cluster.kind === focus) ?? null;
  const pickFocus = (kind: NodeKind | null) => {
    setFocus(kind);
    setSelectedId(null);
  };

  const saveList = async (list: EditableList, items: string[]) => {
    try {
      await saveListChange(profile, list, items);
    } catch {
      setNotice(SAVE_FAILED);
      return;
    }
    setEditing(null);
    await reload();
    setNotice(savedOnPhone("Saved"));
  };

  const uploadPdf = async () => {
    setReading(true);
    try {
      const outcome = await readNewPdf(profile, user?.uid);
      if (outcome === "cancelled") return;
      if (outcome !== "saved") {
        setNotice(outcome);
        return;
      }
      await reload();
      setNotice(savedOnPhone("Graph updated", PDF_KEPT));
    } catch {
      setNotice(SAVE_FAILED);
    } finally {
      setReading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.screen}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: bottomSpace }]}
      >
        <MeHeader name={profile.name} headline={profile.headline} />
        <SyncBanner />
        <View style={styles.graphBox}>
          <GraphFilters clusters={clusters} total={graph.nodes.length - 1} focus={focused?.kind ?? null} onFocus={pickFocus} />
          <ProfileGraph nodes={graph.nodes} selectedId={selectedId} onSelect={setSelectedId} focusKind={focused?.kind ?? null} style={styles.graph} />
          <View style={styles.graphFoot}>
            <View style={styles.graphFootText}>
              <SelectedNode node={selected} total={graph.nodes.length - 1} cluster={focused} />
            </View>
            {focused && <WholeGraphButton onPress={() => pickFocus(null)} />}
          </View>
        </View>
        <UploadPdfButton reading={reading} onPress={uploadPdf} />

        {LISTS.map(({ list, title, color, empty }) => (
          <ListBlock key={list} title={title} items={profile[list]} color={color} empty={empty} onEdit={() => setEditing(list)} />
        ))}

        <View style={styles.linkedIn}>
          <View style={styles.linkedInHead}>
            <Text style={styles.linkedInTitle}>From your LinkedIn</Text>
            <Text style={styles.pdfTag}>{pdfDate(profile.pdfReadAt)}</Text>
          </View>
          <LinkedInFacts facts={profile} showKinds={false} maxRoles={SHOWN_ROLES} />
        </View>

        <Text style={styles.section}>Your code</Text>
        {open && <MeetScreen />}
        <Pressable onPress={signOut} style={styles.signOut} accessibilityRole="button">
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </ScrollView>

      <EditSheet
        list={editing}
        items={editing ? profile[editing] : []}
        skills={profile.skills}
        onCancel={() => setEditing(null)}
        onSave={saveList}
      />
      <BlurView intensity={30} tint="light" style={[styles.statusFade, { height: insets.top }]} />
      <Toast notice={notice} onHide={hideNotice} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  statusFade: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: "rgba(251, 251, 253, 0.7)" },
  content: { paddingHorizontal: 22, gap: 22 },
  graphBox: { backgroundColor: "#f1f3f7", borderRadius: 22, marginTop: -6 },
  graph: { aspectRatio: undefined, height: GRAPH_HEIGHT },
  graphFoot: { flexDirection: "row", alignItems: "flex-start" },
  graphFootText: { flex: 1 },
  linkedIn: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, padding: 14, gap: 4 },
  linkedInHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  linkedInTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  pdfTag: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    color: palette.muted,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 999,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  section: { fontFamily: fonts.display, fontSize: 22, color: palette.ink, marginTop: 4, marginBottom: -10 },
  signOut: { alignSelf: "center", paddingVertical: 10, paddingHorizontal: 16 },
  signOutText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.muted },
});
