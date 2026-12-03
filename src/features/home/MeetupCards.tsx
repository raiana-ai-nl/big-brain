import { StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import type { Meetup } from "./useMeetups";
import { inVenueTime } from "./venue-time";

const SHARED = { skill: "Shared skill", interest: "Shared interest" };

function Card({ meetup }: { meetup: Meetup }) {
  const day = inVenueTime(meetup.startsAt, meetup.timezone, { weekday: "short", day: "numeric", month: "short" });
  const clock = (iso: string) => inVenueTime(iso, meetup.timezone, { hour: "2-digit", minute: "2-digit" });
  const others = meetup.people - 1;
  const kind = meetup.interest ? "interest" : "skill";
  return (
    <View style={styles.card}>
      <View style={styles.via}>
        <View style={[styles.viaDot, { backgroundColor: palette[kind] }]} />
        <Text style={styles.viaText}>{meetup.interest ?? meetup.skill ?? SHARED[kind]}</Text>
      </View>
      <Text style={styles.title}>{`${day}, ${clock(meetup.startsAt)} to ${clock(meetup.endsAt)}`}</Text>
      <Text style={styles.place}>{meetup.room}</Text>
      <Text style={styles.venue}>{meetup.venue}</Text>
      <Text style={styles.people}>{`With ${others} other ${others === 1 ? "person" : "people"} who share this ${kind}.`}</Text>
    </View>
  );
}

// Meetups Big Brain set up for you: the shared skill, when and where. Nothing to accept; just go.
export function MeetupCards({ meetups }: { meetups: Meetup[] }) {
  return (
    <View style={styles.list}>
      {meetups.map((meetup) => (
        <Card key={meetup.id} meetup={meetup} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginHorizontal: 22, gap: 10 },
  card: { gap: 3, borderWidth: 1, borderColor: palette.line, borderRadius: 16, padding: 14 },
  via: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 3, paddingLeft: 7, paddingRight: 9, marginBottom: 6 },
  viaDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.skill },
  viaText: { fontFamily: fonts.body, fontSize: 12, color: palette.inkSoft },
  title: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  place: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink },
  venue: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  people: { fontFamily: fonts.body, fontSize: 13, color: palette.muted, marginTop: 6 },
});
