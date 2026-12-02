import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AnonAvatar } from "@/features/matches/AnonAvatar";
import { FitBadge } from "@/features/matches/FitBadge";
import { fonts, palette } from "@/features/onboarding/theme";

import { DuoIcon, Icon, type DuoName } from "./icons";
import type { Match } from "./useMatches";
import { whereAndWhen } from "./venue-time";

const CARD_WIDTH = 272;
const MAX_REASONS = 3;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

type Reason = { icon: DuoName; text: string };

function reasons(match: Match): Reason[] {
  const skills = match.sharedSkills.map((skill): Reason => ({ icon: "skill", text: `You both know ${skill}` }));
  const interests = match.sharedInterests.map((interest): Reason => ({ icon: "interest", text: `You both care about ${interest}` }));
  const languages = match.sharedLanguages.map((language): Reason => ({ icon: "language", text: `You both speak ${language}` }));
  return [...skills, ...interests, ...languages].slice(0, MAX_REASONS);
}

function age(createdAt: string): string {
  const elapsed = Date.now() - new Date(createdAt).getTime();
  if (elapsed < MINUTE) return "new · just now";
  if (elapsed < HOUR) return `new · ${Math.floor(elapsed / MINUTE)} min ago`;
  return `${Math.floor(elapsed / HOUR)} h ago`;
}

function MatchCard({ match, onDecide }: { match: Match; onDecide: (accept: boolean) => void }) {
  const items = reasons(match);
  const router = useRouter();
  const open = () => router.push({ pathname: "/match/[id]", params: { id: match.id } });
  return (
    <Pressable style={styles.card} onPress={open} accessibilityRole="button" accessibilityLabel="Open match">
      <View style={styles.top}>
        <AnonAvatar id={match.id} />
        <View style={styles.who}>
          <Text style={styles.whoTitle} numberOfLines={1}>Worth meeting</Text>
          <Text style={styles.whoWhen}>{age(match.createdAt)}</Text>
        </View>
        <FitBadge match={match} size={24} />
      </View>
      <View style={styles.reasons}>
        {items.map((reason) => (
          <View key={reason.text} style={styles.reason}>
            <DuoIcon name={reason.icon} />
            <Text style={styles.reasonText}>{reason.text}</Text>
          </View>
        ))}
      </View>
      {match.expired ? (
        <Text style={styles.where}>
          {match.expiredReason === "TIMED_OUT" ? "No longer available: it was not accepted in time." : "No longer available: the meeting time was taken."}
        </Text>
      ) : match.meeting ? (
        <Text style={styles.where} numberOfLines={1}>
          {whereAndWhen(match.meeting.place, match.meeting.startsAt, match.meeting.timezone)}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable style={[styles.button, styles.pass]} onPress={() => onDecide(false)} accessibilityRole="button">
          <Icon name="close" size={16} />
          <Text style={styles.passText}>Pass</Text>
        </Pressable>
        <Pressable
          style={[styles.button, styles.meet, match.expired && styles.unavailable]}
          onPress={() => onDecide(true)}
          disabled={match.expired === true}
          accessibilityRole="button"
        >
          <Icon name="check" size={16} color={palette.surface} />
          <Text style={styles.meetText}>Meet</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

function Note({ children }: { children: string }) {
  return (
    <View style={styles.note}>
      <Text style={styles.noteText}>{children}</Text>
    </View>
  );
}

type MatchCardsProps = { matches: Match[]; loading: boolean; failed: boolean; onDecide: (id: string, accept: boolean) => void };

// "Matches to review": the same matches the push notification announces, without names. Pass or Meet right on the card.
export function MatchCards({ matches, loading, failed, onDecide }: MatchCardsProps) {
  if (loading) return <Note>Looking for your matches…</Note>;
  if (failed && matches.length === 0) return <Note>Join the event Wi‑Fi to see your matches.</Note>;
  if (matches.length === 0) return <Note>No matches to review yet. The agents keep looking while you’re at the event.</Note>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} snapToInterval={CARD_WIDTH + 12} decelerationRate="fast">
      {matches.map((match) => (
        <MatchCard key={match.id} match={match} onDecide={(accept) => onDecide(match.id, accept)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 22, gap: 12, paddingBottom: 4 },
  card: {
    width: CARD_WIDTH,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 22,
    padding: 14,
    gap: 12,
    shadowColor: palette.ink,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  who: { flex: 1 },
  whoTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  whoWhen: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, marginTop: 2 },
  reasons: { gap: 8 },
  reason: { flexDirection: "row", alignItems: "center", gap: 10 },
  reasonText: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.inkSoft },
  where: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted },
  unavailable: { opacity: 0.35 },
  actions: { flexDirection: "row", gap: 8 },
  button: { flex: 1, height: 42, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  pass: { borderWidth: 1, borderColor: palette.line },
  passText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  meet: { backgroundColor: palette.accent },
  meetText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  note: { marginHorizontal: 22, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 16 },
  noteText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
});
