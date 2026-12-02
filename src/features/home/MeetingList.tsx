import { StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import type { Match } from "./useMatches";
import { whereAndWhen } from "./venue-time";

const MAX_ROWS = 3;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function Row({ match, last }: { match: Match; last: boolean }) {
  const name = match.person?.name ?? "Your match";
  const shared = match.sharedSkills[0] ?? match.sharedInterests[0] ?? match.sharedLanguages[0];
  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={styles.node} />
        {!last && <View style={styles.line} />}
      </View>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(name)}</Text>
      </View>
      <View style={styles.text}>
        <Text style={styles.name}>{name}</Text>
        {match.person?.headline ? <Text style={styles.headline} numberOfLines={1}>{match.person.headline}</Text> : null}
        {match.meeting ? (
          <Text style={styles.where} numberOfLines={1}>
            {whereAndWhen(match.meeting.place, match.meeting.startsAt, match.meeting.timezone)}
          </Text>
        ) : null}
        {shared ? (
          <View style={styles.via}>
            <View style={styles.viaDot} />
            <Text style={styles.viaText}>{shared}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// People you both said yes to. Names show here because a meeting only exists once both pressed Meet.
export function MeetingList({ meetings }: { meetings: Match[] }) {
  if (meetings.length === 0) {
    return <Text style={styles.empty}>When you and a match both press Meet, they show up here.</Text>;
  }
  const shown = meetings.slice(0, MAX_ROWS);
  return (
    <View style={styles.list}>
      {shown.map((match, i) => (
        <Row key={match.id} match={match} last={i === shown.length - 1} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginHorizontal: 22 },
  row: { flexDirection: "row", gap: 12, minHeight: 64 },
  rail: { width: 12, alignItems: "center" },
  node: { width: 11, height: 11, borderRadius: 6, backgroundColor: palette.skill, marginTop: 14, borderWidth: 3, borderColor: palette.surface },
  line: { flex: 1, width: 1.5, backgroundColor: palette.line, marginTop: 2 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: palette.inkSoft, alignItems: "center", justifyContent: "center", marginTop: 4 },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: palette.surface },
  text: { flex: 1, paddingTop: 4, paddingBottom: 12, gap: 2 },
  name: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  headline: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  where: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.ink },
  via: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 3, paddingLeft: 7, paddingRight: 9, marginTop: 4 },
  viaDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.skill },
  viaText: { fontFamily: fonts.body, fontSize: 12, color: palette.inkSoft },
  empty: { marginHorizontal: 22, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
});
