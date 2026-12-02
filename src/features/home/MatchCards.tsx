import { Canvas, Circle, Line, vec } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { mulberry32 } from "@/features/onboarding/brain/brain-shape";
import { fonts, palette } from "@/features/onboarding/theme";

import { DuoIcon, Icon, type DuoName } from "./icons";
import type { Match } from "./useMatches";
import { whereAndWhen } from "./venue-time";

const CARD_WIDTH = 272;
const MAX_REASONS = 3;
const AVATAR = 34;
const AVATAR_COLORS = [palette.skill, palette.interest, palette.company, palette.school, palette.skill];
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

type Reason = { icon: DuoName; text: string };

function reasons(match: Match): Reason[] {
  const skills = match.sharedSkills.map((skill): Reason => ({ icon: "skill", text: `You both know ${skill}` }));
  const languages = match.sharedLanguages.map((language): Reason => ({ icon: "language", text: `You both speak ${language}` }));
  return [...skills, ...languages].slice(0, MAX_REASONS);
}

function age(createdAt: string): string {
  const elapsed = Date.now() - new Date(createdAt).getTime();
  if (elapsed < MINUTE) return "new · just now";
  if (elapsed < HOUR) return `new · ${Math.floor(elapsed / MINUTE)} min ago`;
  return `${Math.floor(elapsed / HOUR)} h ago`;
}

// A small abstract graph standing in for the person, since matches never show who they are.
function AnonAvatar({ seed }: { seed: number }) {
  const points = useMemo(() => {
    const random = mulberry32(seed);
    return AVATAR_COLORS.map((color, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / AVATAR_COLORS.length + random() * 0.5;
      return { x: AVATAR / 2 + Math.cos(angle) * 11, y: AVATAR / 2 + Math.sin(angle) * 11, color };
    });
  }, [seed]);
  const centre = vec(AVATAR / 2, AVATAR / 2);
  return (
    <View style={styles.avatar}>
      <Canvas style={{ width: AVATAR, height: AVATAR }}>
        {points.map((p, i) => (
          <Line key={`l${i}`} p1={centre} p2={vec(p.x, p.y)} color="#c3c8d3" strokeWidth={1} />
        ))}
        {points.map((p, i) => (
          <Circle key={`c${i}`} cx={p.x} cy={p.y} r={2.6} color={p.color} />
        ))}
        <Circle c={centre} r={4.6} color={palette.ink} />
      </Canvas>
    </View>
  );
}

function MatchCard({ match, index, onDecide }: { match: Match; index: number; onDecide: (accept: boolean) => void }) {
  const items = reasons(match);
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <AnonAvatar seed={40 + index} />
        <View style={styles.who}>
          <Text style={styles.whoTitle} numberOfLines={1}>Worth meeting</Text>
          <Text style={styles.whoWhen}>{age(match.createdAt)}</Text>
        </View>
        <View style={styles.fit}>
          <Text style={styles.fitNumber}>{match.score}</Text>
          <Text style={styles.fitLabel}>in common</Text>
        </View>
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
    </View>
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
      {matches.map((match, i) => (
        <MatchCard key={match.id} match={match} index={i} onDecide={(accept) => onDecide(match.id, accept)} />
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
  avatar: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center" },
  who: { flex: 1 },
  whoTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  whoWhen: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, marginTop: 2 },
  fit: { alignItems: "flex-end" },
  fitNumber: { fontFamily: fonts.display, fontSize: 24, lineHeight: 26, color: palette.ink },
  fitLabel: { fontFamily: fonts.mono, fontSize: 10, color: palette.muted },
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
