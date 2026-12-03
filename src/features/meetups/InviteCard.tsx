import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { DuoIcon, Icon } from "@/features/home/icons";
import type { Meetup } from "@/features/home/useMeetups";
import { DecisionButtons } from "@/features/matches/DecisionButtons";
import { Chip } from "@/features/matches/ReasonGroups";
import { fonts, palette } from "@/features/onboarding/theme";

import { setMeetupDecision } from "./meetup-decisions";
import { isExampleMeetup } from "./meetup-examples";
import { answers, goingCount, sharedOf, slot, startsIn, tableName } from "./meetup-format";
import { TableArt } from "./TableArt";

function whyYou({ name, kind }: ReturnType<typeof sharedOf>): string {
  if (kind === "interest") return `You're all interested in ${name}`;
  return name ? `You all know ${name}` : "You share a skill";
}

function useOpen(meetup: Meetup) {
  const router = useRouter();
  return () => router.push({ pathname: "/meetup/[id]", params: { id: meetup.id } });
}

export function TableTile({ meetup, size = 44 }: { meetup: Meetup; size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.32 }]}>
      <TableArt size={size * 0.9} people={meetup.people} />
    </View>
  );
}

function Going({ meetup }: { meetup: Meetup }) {
  return (
    <View style={styles.going}>
      <Text style={styles.goingNumber}>{goingCount(meetup)}</Text>
      <Text style={styles.goingLabel}>going</Text>
    </View>
  );
}

// A table Big Brain set up for you, as a small card like a match: when and where, how many are going, why you, and go or not.
export function InviteCard({ meetup }: { meetup: Meetup }) {
  const open = useOpen(meetup);
  const shared = sharedOf(meetup);
  return (
    <Pressable style={styles.card} onPress={open} accessibilityRole="button" accessibilityLabel={`Open ${tableName(meetup)}`}>
      <View style={styles.top}>
        <TableTile meetup={meetup} />
        <View style={styles.who}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{tableName(meetup)}</Text>
            <Text style={[styles.new, isExampleMeetup(meetup) && styles.example]}>{isExampleMeetup(meetup) ? "example" : "new"}</Text>
          </View>
          <Text style={styles.when}>{`${slot(meetup)} · ${meetup.room} · ${startsIn(meetup)}`}</Text>
          <Text style={styles.when}>{answers(meetup)}</Text>
          {meetup.description ? <Text style={styles.when} numberOfLines={2}>{meetup.description}</Text> : null}
        </View>
        <Going meetup={meetup} />
      </View>
      <View style={styles.group}>
        <View style={styles.head}>
          <DuoIcon name={shared.kind} size={24} />
          <Text style={styles.label}>Why you</Text>
        </View>
        <View style={styles.chips}>
          <Chip label={whyYou(shared)} color={palette[shared.kind]} />
        </View>
      </View>
      {meetup.topics && meetup.topics.length > 0 && (
        <View style={styles.group}>
          <View style={styles.head}>
            <DuoIcon name="interest" size={24} />
            <Text style={styles.label}>Topics</Text>
          </View>
          <View style={styles.chips}>
            {meetup.topics.map((topic) => (
              <Chip key={topic} label={topic} color={palette.interest} />
            ))}
          </View>
        </View>
      )}
      <DecisionButtons onDecide={(yes) => setMeetupDecision(meetup.id, yes ? "GOING" : "NOT_GOING")} no="Not going" yes="I'll go" />
      <Pressable style={styles.more} onPress={open} hitSlop={8} accessibilityRole="link">
        <Text style={styles.moreText}>Know more</Text>
        <Icon name="chevron" size={14} color={palette.person} />
      </Pressable>
    </Pressable>
  );
}

// A table set up for other people. It opens like your own, and there you can say you'll go too.
export function OtherRow({ meetup }: { meetup: Meetup }) {
  const open = useOpen(meetup);
  return (
    <Pressable style={styles.row} onPress={open} accessibilityRole="button" accessibilityLabel={`Open ${tableName(meetup)}`}>
      <TableTile meetup={meetup} size={40} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{tableName(meetup)}</Text>
        <Text style={styles.rowSub}>{`${slot(meetup)} · ${meetup.room}`}</Text>
        <Text style={styles.rowSub}>{answers(meetup)}</Text>
      </View>
      <Text style={styles.tag}>{startsIn(meetup)}</Text>
    </Pressable>
  );
}

// A table you said you'll go to.
export function GoingRow({ meetup }: { meetup: Meetup }) {
  const open = useOpen(meetup);
  return (
    <Pressable style={styles.row} onPress={open} accessibilityRole="button">
      <TableTile meetup={meetup} size={40} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{tableName(meetup)}</Text>
        <Text style={styles.rowSub}>{`${slot(meetup)} · ${meetup.room}`}</Text>
        <Text style={styles.rowSub}>{answers(meetup)}</Text>
      </View>
      <Text style={styles.tag}>{startsIn(meetup)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 22,
    padding: 14,
    gap: 12,
    shadowColor: palette.ink,
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  tile: { backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center" },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  who: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  new: { fontFamily: fonts.mono, fontSize: 10, color: palette.surface, backgroundColor: palette.person, borderRadius: 999, overflow: "hidden", paddingHorizontal: 7, paddingVertical: 1 },
  example: { backgroundColor: "#d98a2b" },
  when: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, marginTop: 2 },
  going: { alignItems: "flex-end" },
  goingNumber: { fontFamily: fonts.display, fontSize: 24, lineHeight: 26, color: palette.ink },
  goingLabel: { fontFamily: fonts.mono, fontSize: 10, color: palette.muted },
  group: { gap: 6 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  more: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  moreText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.person },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  rowSub: { fontFamily: fonts.body, fontSize: 12.5, color: palette.muted },
  tag: { fontFamily: fonts.mono, fontSize: 11, color: palette.accent, backgroundColor: palette.accentSoft, borderRadius: 999, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 3 },
});
