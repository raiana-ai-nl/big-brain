import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DuoIcon, Icon } from "@/features/home/icons";
import { useOtherMeetups, type Meetup } from "@/features/home/useMeetups";
import { DecisionButtons } from "@/features/matches/DecisionButtons";
import { GrowingGraph } from "@/features/matches/GrowingGraph";
import { Chip } from "@/features/matches/ReasonGroups";
import { TableTile } from "@/features/meetups/InviteCard";
import { decisionOf, setMeetupDecision, useMeetupDecisions, type MeetupDecision } from "@/features/meetups/meetup-decisions";
import { answers, clockAt, dayOf, sharedOf, startsIn, tableName } from "@/features/meetups/meetup-format";
import { TableArt } from "@/features/meetups/TableArt";
import { useTableFeed } from "@/features/meetups/useTableFeed";
import { fonts, palette } from "@/features/onboarding/theme";

const MEETINGS_ROUTE = "/meetings";
const TABLE_ART_SIZE = 200;

const OUTCOME: Record<MeetupDecision, string> = {
  GOING: "You're going. Be there a few minutes early, and scan each other's code when you sit down.",
  NOT_GOING: "You said you won't go. Change your mind any time before it starts.",
};

function Group({ icon, label, children }: { icon: "skill" | "interest"; label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        <DuoIcon name={icon} size={30} />
        <Text style={styles.groupLabel}>{label}</Text>
      </View>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

function Details({ meetup, decision }: { meetup: Meetup; decision: MeetupDecision | undefined }) {
  const shared = sharedOf(meetup);
  return (
    <View style={styles.body}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.time}>{clockAt(meetup, meetup.startsAt)}</Text>
          <Text style={styles.name}>{tableName(meetup)}</Text>
          <Text style={styles.sub}>{`until ${clockAt(meetup, meetup.endsAt)} · ${meetup.people} invited`}</Text>
        </View>
        <TableTile meetup={meetup} />
      </View>

      <View style={styles.tableBox}>
        <View style={styles.tableArt}>
          <TableArt size={TABLE_ART_SIZE} people={meetup.people} />
        </View>
        <View style={styles.legend}>
          <Text style={styles.legendText}>you</Text>
          <Text style={styles.legendText}>{`${answers(meetup)} · names hidden`}</Text>
        </View>
      </View>

      {meetup.description ? <Text style={styles.about}>{meetup.description}</Text> : null}
      <Group icon={shared.kind} label="What brings you together">
        <Chip label={shared.name ?? "A shared skill"} color={palette[shared.kind]} />
        {(meetup.coveredTopics ?? []).map((topic) => (
          <Chip key={topic} label={topic} color={palette[shared.kind]} />
        ))}
      </Group>
      {meetup.topics && meetup.topics.length > 0 && (
        <Group icon="interest" label="Topics to talk about">
          {meetup.topics.map((topic) => (
            <Chip key={topic} label={topic} color={palette.interest} />
          ))}
        </Group>
      )}
      {meetup.shares && meetup.shares.length > 0 && (
        <View style={styles.shares}>
          <Text style={styles.sharesLabel}>What you can share</Text>
          {meetup.shares.map((share) => (
            <Text key={share} style={styles.share}>{`• ${share}`}</Text>
          ))}
        </View>
      )}

      <View style={styles.where}>
        <View style={styles.pin}>
          <Icon name="pin" size={18} color={palette.company} />
        </View>
        <View style={styles.whereText}>
          <Text style={styles.room}>{meetup.room}</Text>
          <Text style={styles.venue}>{`${meetup.venue} · ${dayOf(meetup)}`}</Text>
        </View>
      </View>

      {decision ? (
        <Text style={[styles.outcome, decision === "NOT_GOING" && styles.outcomeNo]}>{OUTCOME[decision]}</Text>
      ) : (
        <Text style={styles.why}>
          {meetup.recommended === false ? "Everyone invited to this table" : "Braive put you here because everyone at this table"}{" "}
          {shared.kind === "interest" ? "is interested in" : "knows"} <Text style={styles.whyBold}>{shared.name ?? "the same skill"}</Text>.
          {meetup.recommended === false ? " You were not invited, but you can go while there is a seat." : " You see who they are when you sit down and scan each other’s code."}
        </Text>
      )}
    </View>
  );
}

// One table Big Brain set up for you: when and where, who's going, why you, and go or not. Opened from a card or its notification.
export default function MeetupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { meetups, loading } = useTableFeed();
  const others = useOtherMeetups();
  const decisions = useMeetupDecisions();
  // Your own table, or one set up for other people that you opened from "also happening".
  const meetup = meetups.find((m) => m.id === id) ?? others.find((m) => m.id === id);
  const decision = meetup ? decisionOf(meetup, decisions) : undefined;
  const back = () => (router.canGoBack() ? router.back() : router.replace(MEETINGS_ROUTE));

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }}>
        <View style={styles.topRow}>
          <Pressable onPress={back} style={styles.back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back to meetings">
            <View style={styles.flip}>
              <Icon name="chevron" size={16} />
            </View>
            <Text style={styles.backText}>Meetings</Text>
          </Pressable>
          {meetup && <Text style={styles.when}>{startsIn(meetup)}</Text>}
        </View>
        {loading && (
          <View style={styles.loading}>
            <GrowingGraph size={64} />
          </View>
        )}
        {!loading && !meetup && <Text style={styles.missing}>This table is no longer in your list.</Text>}
        {meetup && <Details meetup={meetup} decision={decision} />}
      </ScrollView>
      {meetup && (
        <View style={[styles.actions, { paddingBottom: insets.bottom + 12 }]}>
          <DecisionButtons
            onDecide={(yes) => setMeetupDecision(meetup.id, yes ? "GOING" : "NOT_GOING")}
            tall
            no="Not going"
            yes="I'll go"
            yesChosen="You're going"
            chosen={decision === "GOING" ? "yes" : decision === "NOT_GOING" ? "no" : undefined}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 22, height: 36 },
  back: { flexDirection: "row", alignItems: "center", gap: 4 },
  flip: { transform: [{ scaleX: -1 }] },
  backText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  when: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted },
  loading: { alignItems: "center", marginTop: 80 },
  missing: { margin: 22, fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  body: { paddingHorizontal: 22, gap: 16, marginTop: 10 },
  head: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  headText: { flex: 1 },
  time: { fontFamily: fonts.display, fontSize: 54, lineHeight: 56, letterSpacing: -2, color: palette.ink },
  name: { fontFamily: fonts.display, fontSize: 18, color: palette.ink, marginTop: 2 },
  sub: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted, marginTop: 6 },
  tableBox: { backgroundColor: "#f1f3f7", borderRadius: 22, paddingTop: 6, paddingBottom: 10, paddingHorizontal: 12 },
  tableArt: { alignItems: "center" },
  legend: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 },
  legendText: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  group: { gap: 6 },
  groupHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  groupLabel: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  where: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 14, backgroundColor: "#ffffff" },
  pin: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#fbeedd", alignItems: "center", justifyContent: "center" },
  whereText: { flex: 1, gap: 2 },
  room: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  venue: { fontFamily: fonts.body, fontSize: 12.5, color: palette.muted },
  why: { backgroundColor: "#f1f3f7", borderRadius: 16, padding: 14, fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: palette.inkSoft },
  whyBold: { fontFamily: fonts.bodySemibold, color: palette.ink },
  about: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: palette.ink },
  shares: { gap: 6 },
  sharesLabel: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  share: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.inkSoft },
  outcome: { backgroundColor: palette.accentSoft, borderRadius: 16, padding: 14, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: palette.ink },
  outcomeNo: { backgroundColor: "#f1f3f7", color: palette.inkSoft },
  actions: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 12, backgroundColor: "rgba(251, 251, 253, 0.94)", borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
});
