import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/features/home/icons";
import { GrowingGraph } from "@/features/matches/GrowingGraph";
import { fonts, palette } from "@/features/onboarding/theme";

import { firstName, initialsOf, linkedinHref, removeConnection, type Connection, type ThirdPartyInterest } from "./connections";
import type { CommonKind, Comparison } from "./in-common";
import { MeetingsTogether } from "./MeetingsTogether";
import { SideBySide } from "./SideBySide";
import { usePerson } from "./usePerson";

const CONNECTIONS_ROUTE = "/connections";
const CHAT_ROUTE = "/chat/[id]";
const MET = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const KIND_COLOR: Record<CommonKind, string> = { skill: palette.skill, interest: palette.interest, goal: palette.inkSoft };

type Action = { label: string; icon: IconName; onPress: () => void };

function actionsFor(connection: Connection, chat: (() => void) | null): Action[] {
  const actions: Action[] = [];
  if (connection.email) actions.push({ label: "Email", icon: "mail", onPress: () => void Linking.openURL(`mailto:${connection.email}`) });
  if (connection.linkedinUrl) actions.push({ label: "LinkedIn", icon: "linkedin", onPress: () => void Linking.openURL(linkedinHref(connection.linkedinUrl!)) });
  if (chat) actions.push({ label: "Chat", icon: "chat", onPress: chat });
  return actions;
}

const ABOUT_LINES = 2;
// Shorter than this fits in the collapsed box, so it needs no "See more".
const ABOUT_SHORT_CHARS = 90;

// Their bio in a grey box: the first few lines, and "See more" for the rest.
function About({ summary }: { summary: string }) {
  const [open, setOpen] = useState(false);
  const long = summary.length > ABOUT_SHORT_CHARS;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>About</Text>
      <View style={styles.aboutBox}>
        <Text style={styles.about} numberOfLines={open || !long ? undefined : ABOUT_LINES}>
          {summary}
        </Text>
        {long && (
          <Pressable onPress={() => setOpen((o) => !o)} hitSlop={8} accessibilityRole="button">
            <Text style={styles.seeMore}>{open ? "See less" : "See more"}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function InCommon({ comparison }: { comparison: Comparison }) {
  if (comparison.common.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>In common</Text>
      {comparison.common.map((thing, i) => (
        <View key={`${thing.kind}:${thing.name}`} style={[styles.commonRow, i > 0 && styles.rowLine]}>
          <View style={[styles.commonDot, { backgroundColor: KIND_COLOR[thing.kind] }]} />
          <View style={styles.commonText}>
            <Text style={styles.commonName}>{thing.name}</Text>
            <Text style={styles.commonWhy}>{thing.why}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

// What their phone passed on about the people they met before you: interests you did not have yet, with how many of
// those people have each. It never says who they are.
function FromTheirNetwork({ them, interests }: { them: string; interests: ThirdPartyInterest[] }) {
  if (interests.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{`From the people ${them} met`}</Text>
      <Text style={styles.networkLead}>{`Interests of ${them}’s other connections that are new to you. You see how many have each, not who.`}</Text>
      <View style={styles.networkChips}>
        {interests.map((interest) => (
          <View key={interest.name} style={styles.networkChip}>
            <View style={styles.networkDot} />
            <Text style={styles.networkName}>{interest.name}</Text>
            <Text style={styles.networkCount}>{`${interest.people} ${interest.people === 1 ? "person" : "people"}`}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Contact({ connection }: { connection: Connection }) {
  const rows = [
    connection.email && { icon: "mail" as IconName, value: connection.email, kind: "email", href: `mailto:${connection.email}` },
    connection.linkedinUrl && { icon: "linkedin" as IconName, value: connection.linkedinUrl.replace(/^https?:\/\/(www\.)?/i, ""), kind: "linkedin", href: linkedinHref(connection.linkedinUrl) },
  ].filter((row): row is { icon: IconName; value: string; kind: string; href: string } => Boolean(row));
  if (rows.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Contact</Text>
      <View style={styles.contact}>
        {rows.map((row, i) => (
          <Pressable key={row.kind} style={[styles.contactRow, i > 0 && styles.rowLine]} onPress={() => void Linking.openURL(row.href)} accessibilityRole="link">
            <Icon name={row.icon} size={18} color={palette.muted} />
            <View style={styles.contactText}>
              <Text style={styles.contactValue} numberOfLines={1}>
                {row.value}
              </Text>
              <Text style={styles.contactKind}>{row.kind}</Text>
            </View>
            <Text style={styles.open}>Open</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// One person you met: who they are, ways to reach them, the two of you side by side with what you have in common,
// what came from the people they met, their bio and contact details. Everything comes from the graph their phone sent yours.
export function PersonScreen({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { connection, comparison, chatMatchId, myInitial, thirdParty } = usePerson(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace(CONNECTIONS_ROUTE));

  if (connection === undefined) {
    return (
      <View style={[styles.screen, styles.centre]}>
        <GrowingGraph size={64} />
      </View>
    );
  }
  if (connection === null) {
    return (
      <View style={[styles.screen, styles.centre, { paddingHorizontal: 32 }]}>
        <Text style={styles.missing}>This person isn’t on this phone anymore.</Text>
        <Pressable onPress={back} accessibilityRole="button">
          <Text style={styles.open}>Back to Connections</Text>
        </Pressable>
      </View>
    );
  }

  const them = firstName(connection);
  // Asks first: it deletes what their phone sent, and only a new swap brings it back.
  const remove = () =>
    Alert.alert(`Remove ${them}?`, `Everything ${them} shared is deleted from this phone. To get it back you have to scan codes again.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          void removeConnection(connection.id)
            .then(back)
            .catch(() => Alert.alert("Couldn't remove", "Nothing was deleted. Try again.")),
      },
    ]);
  const actions = actionsFor(connection, chatMatchId ? () => router.push({ pathname: CHAT_ROUTE, params: { id: chatMatchId } }) : null);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }}>
      <View style={styles.backRow}>
        <Pressable onPress={back} style={styles.back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back to Connections">
          <View style={styles.chevron}>
            <Icon name="chevron" size={16} />
          </View>
          <Text style={styles.backText}>Connections</Text>
        </Pressable>
        {connection.metAt && <Text style={styles.metAt}>{`met ${MET.format(new Date(connection.metAt))}`}</Text>}
      </View>

      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initialsOf(connection.name)}</Text>
        </View>
        <Text style={styles.name}>{connection.name ?? "Someone you met"}</Text>
        {connection.headline && <Text style={styles.headline}>{connection.headline}</Text>}
        {connection.location && <Text style={styles.location}>{connection.location}</Text>}
      </View>

      {actions.length > 0 && (
        <View style={styles.actions}>
          {actions.map((action, i) => (
            <Pressable key={action.label} style={[styles.action, i === 0 && styles.actionPrimary]} onPress={action.onPress} accessibilityRole="button">
              <Icon name={action.icon} size={19} color={i === 0 ? palette.surface : palette.person} />
              <Text style={[styles.actionText, i === 0 && styles.actionTextPrimary]}>{action.label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {comparison && (
        <View style={styles.pair}>
          <Text style={styles.pairHead}>{comparison.common.length > 0 ? `${comparison.common.length} ${comparison.common.length === 1 ? "thing" : "things"} in common with ${them}` : `You and ${them}`}</Text>
          {comparison.goalLine && <Text style={styles.pairSub}>{comparison.goalLine}</Text>}
          <SideBySide
            myInitial={myInitial}
            theirInitial={initialsOf(connection.name).charAt(0)}
            theirName={them}
            common={comparison.common}
            onlyMine={comparison.onlyMine}
            onlyTheirs={comparison.onlyTheirs}
          />
        </View>
      )}
      {comparison && <InCommon comparison={comparison} />}
      <FromTheirNetwork them={them} interests={thirdParty} />

      {connection.summary && <About summary={connection.summary} />}
      <MeetingsTogether connection={connection} />
      <Contact connection={connection} />
      <View style={styles.private}>
        <Icon name="lock" size={14} color={palette.accent} />
        <Text style={styles.privateText}>{`${them} shared this when you scanned codes. It stays on your phone; Braive never gets it.`}</Text>
      </View>
      <Pressable onPress={remove} style={({ pressed }) => [styles.remove, pressed && styles.removePressed]} accessibilityRole="button">
        <Text style={styles.removeText}>{`Remove ${them} from this phone`}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  centre: { alignItems: "center", justifyContent: "center", gap: 12 },
  missing: { fontFamily: fonts.body, fontSize: 15, color: palette.muted, textAlign: "center" },
  backRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 22 },
  back: { flexDirection: "row", alignItems: "center", gap: 4, height: 36 },
  chevron: { transform: [{ scaleX: -1 }] },
  backText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  metAt: { fontFamily: fonts.mono, fontSize: 11.5, color: palette.muted },
  hero: { alignItems: "center", paddingHorizontal: 22, marginTop: 10, gap: 4 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: palette.inkSoft, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 24, color: palette.surface },
  name: { fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.5, color: palette.ink, textAlign: "center" },
  headline: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted, textAlign: "center", maxWidth: 300 },
  location: { fontFamily: fonts.mono, fontSize: 11.5, color: palette.muted, marginTop: 2 },
  actions: { flexDirection: "row", gap: 8, marginTop: 16, marginHorizontal: 22 },
  action: { flex: 1, height: 58, borderRadius: 16, borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center", gap: 3 },
  actionPrimary: { backgroundColor: palette.accent, borderColor: palette.accent },
  actionText: { fontFamily: fonts.bodySemibold, fontSize: 12, color: palette.ink },
  actionTextPrimary: { color: palette.surface },
  pair: { marginTop: 18, marginHorizontal: 22, borderRadius: 22, backgroundColor: "#f1f3f7", paddingTop: 14, paddingHorizontal: 10, paddingBottom: 8 },
  pairHead: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink, paddingHorizontal: 6 },
  pairSub: { fontFamily: fonts.body, fontSize: 13, color: palette.muted, paddingHorizontal: 6, marginTop: 2, marginBottom: 4 },
  section: { marginTop: 18, marginHorizontal: 22 },
  sectionTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink, marginBottom: 6 },
  rowLine: { borderTopWidth: 1, borderTopColor: palette.line },
  commonRow: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  commonDot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
  commonText: { flex: 1 },
  commonName: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  commonWhy: { fontFamily: fonts.body, fontSize: 12.5, color: palette.muted, marginTop: 1 },
  networkLead: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: palette.muted, marginBottom: 8 },
  networkChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  networkChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 5, paddingLeft: 9, paddingRight: 11 },
  networkDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.interest },
  networkName: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.ink },
  networkCount: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.muted },
  remove: { alignSelf: "center", marginTop: 18, paddingVertical: 10, paddingHorizontal: 16 },
  removePressed: { opacity: 0.6 },
  removeText: { fontFamily: fonts.bodyMedium, fontSize: 13.5, color: palette.school },
  aboutBox: { gap: 8, borderRadius: 16, backgroundColor: "#f1f3f7", paddingVertical: 12, paddingHorizontal: 14 },
  about: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: palette.inkSoft },
  seeMore: { fontFamily: fonts.bodySemibold, fontSize: 13, color: palette.person },
  contact: { borderRadius: 16, borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff" },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, paddingHorizontal: 14 },
  contactText: { flex: 1 },
  contactValue: { fontFamily: fonts.body, fontSize: 13.5, color: palette.ink },
  contactKind: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.muted },
  open: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: palette.person },
  private: { flexDirection: "row", gap: 8, marginTop: 14, marginHorizontal: 22, padding: 10, borderRadius: 12, backgroundColor: "#f1f3f7" },
  privateText: { flex: 1, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: palette.inkSoft },
});
