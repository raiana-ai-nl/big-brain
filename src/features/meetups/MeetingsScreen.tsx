import { useRouter } from "expo-router";
import { Alert, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/features/home/icons";
import { useTabBarSpace } from "@/features/home/TabBar";
import { useOtherMeetups } from "@/features/home/useMeetups";
import { createMeeting, useMeetings } from "@/features/meeting/meeting-store";
import { PullToMatch, usePullScroll } from "@/features/matches/PullToMatch";
import { fonts, palette } from "@/features/onboarding/theme";

import { GoingRow, InviteCard, OtherRow } from "./InviteCard";
import { decisionOf, useMeetupDecisions } from "./meetup-decisions";
import { hasEnded } from "./meetup-format";
import { MyMeetings } from "./MyMeetings";
import { useTableFeed } from "./useTableFeed";

const RECORD_RED = "#e0475b";
const SCAN_ROUTE = "/scan-meeting";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

function SectionLabel({ title, count }: { title: string; count?: number }) {
  return (
    <View style={styles.label}>
      <Text style={styles.labelText}>{title}</Text>
      {count !== undefined && <Text style={styles.labelText}>{count}</Text>}
    </View>
  );
}

function ActionTile({ icon, hint, title, dark, onPress }: { icon: IconName; hint: string; title: string; dark?: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.tile, dark && styles.tileDark]} onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
      <View style={[styles.tileIcon, dark ? styles.tileIconRecord : styles.tileIconScan]}>
        <Icon name={icon} size={18} color={dark ? palette.surface : palette.person} />
      </View>
      <Text style={[styles.tileHint, dark && styles.tileHintDark]}>{hint}</Text>
      <Text style={[styles.tileTitle, dark && styles.tileTitleDark]}>{title}</Text>
    </Pressable>
  );
}

function Note({ children }: { children: string }) {
  return <Text style={styles.note}>{children}</Text>;
}

// The Meetings tab: tables Big Brain set up for you (go or not), the ones you're going to, the other tables happening,
// recording a conversation or joining someone else's, and the meetings you recorded or joined.
export function MeetingsScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const router = useRouter();
  const { meetups, loading, failed, examples, refresh } = useTableFeed();
  const decisions = useMeetupDecisions();
  const otherTables = useOtherMeetups().filter((meetup) => !hasEnded(meetup));
  const meetings = useMeetings();
  const { scrollY, onScroll } = usePullScroll();
  const upcoming = meetups.filter((meetup) => !hasEnded(meetup));
  const invites = upcoming.filter((meetup) => !decisionOf(meetup, decisions));
  // A table you were not invited to moves up to "going" once you say you'll go.
  const going = [...upcoming, ...otherTables].filter((meetup) => decisionOf(meetup, decisions) === "GOING");
  const others = otherTables.filter((meetup) => decisionOf(meetup, decisions) !== "GOING");

  function newMeeting() {
    try {
      const meeting = createMeeting();
      router.push({ pathname: "/meeting/[id]", params: { id: meeting.id } });
    } catch (error) {
      Alert.alert("Could not create the meeting", message(error));
    }
  }

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        style={styles.screen}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor="transparent" />}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: bottomSpace }}
      >
        <View style={styles.pad}>
          <Text style={styles.title}>Meetings</Text>
          <Text style={styles.sum}>tables, and the talks you record</Text>
        </View>

        {(loading || invites.length > 0 || going.length === 0) && (
          <>
            <SectionLabel title="recommended for you · say if you'll go" count={loading ? undefined : invites.length} />
            <View style={styles.cards}>
              {loading && <Note>Looking for your tables…</Note>}
              {examples && <Text style={styles.example}>Example tables. The server has no table for you yet, so a development build shows these to design and build against.</Text>}
              {!loading && failed && meetups.length === 0 && <Note>Join the event Wi‑Fi to see your tables.</Note>}
              {!loading && !failed && invites.length === 0 && going.length === 0 && (
                <Note>No table yet. Big Brain puts you at one with people who share a skill, and you get a notification.</Note>
              )}
              {invites.map((meetup) => (
                <InviteCard key={meetup.id} meetup={meetup} />
              ))}
            </View>
          </>
        )}

        {going.length > 0 && (
          <>
            <SectionLabel title="going" count={going.length} />
            <View style={styles.pad}>
              {going.map((meetup) => (
                <GoingRow key={meetup.id} meetup={meetup} />
              ))}
            </View>
          </>
        )}

        {others.length > 0 && (
          <>
            <SectionLabel title="also happening" count={others.length} />
            <View style={styles.pad}>
              {others.map((meetup) => (
                <OtherRow key={meetup.id} meetup={meetup} />
              ))}
            </View>
          </>
        )}

        <SectionLabel title="met someone?" />
        <View style={styles.tiles}>
          <ActionTile icon="mic" hint="record the talk" title="New meeting" dark onPress={newMeeting} />
          <ActionTile icon="qr" hint="they're recording" title="Scan to join" onPress={() => router.push(SCAN_ROUTE)} />
        </View>

        <SectionLabel title="your meetings" count={meetings.length} />
        <View style={styles.pad}>
          <MyMeetings meetings={meetings} />
        </View>
      </Animated.ScrollView>
      <PullToMatch scrollY={scrollY} refreshing={false} top={insets.top} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  pad: { paddingHorizontal: 22 },
  title: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: -1, color: palette.ink, marginTop: 8 },
  sum: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted, marginTop: 6 },
  label: { flexDirection: "row", justifyContent: "space-between", marginTop: 22, marginBottom: 8, marginHorizontal: 22 },
  labelText: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  cards: { gap: 12, paddingHorizontal: 22 },
  tiles: { flexDirection: "row", gap: 10, paddingHorizontal: 22 },
  tile: { flex: 1, gap: 6, backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, padding: 13 },
  tileDark: { backgroundColor: palette.ink, borderColor: palette.ink },
  tileIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  tileIconRecord: { backgroundColor: RECORD_RED },
  tileIconScan: { backgroundColor: "#e8eefb" },
  tileHint: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  tileHintDark: { color: "rgba(255, 255, 255, 0.7)" },
  tileTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  tileTitleDark: { color: palette.surface },
  example: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 16, color: "#8a5512", backgroundColor: "#fdf1e3", borderRadius: 12, overflow: "hidden", padding: 10 },
  note: { borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 16, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
});
