import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import type { Match } from "@/features/home/useMatches";
import { fonts, palette } from "@/features/onboarding/theme";

import { AnonAvatar } from "./AnonAvatar";
import { DecisionButtons } from "./DecisionButtons";
import { FitBadge } from "./FitBadge";
import { ago, fitText, hasFit, isNew, sharedCount, topShared } from "./match-format";
import { ReasonGroups } from "./ReasonGroups";

function useOpen(match: Match) {
  const router = useRouter();
  return () => router.push({ pathname: "/match/[id]", params: { id: match.id } });
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function fitLine(match: Match): string {
  return hasFit(match) ? `${fitText(match)}% fit` : `${sharedCount(match)} in common`;
}

// A match to review: anonymous, with the fit, everything you share grouped by kind, Pass and Meet, and Know more.
export function ReviewCard({ match, onDecide }: { match: Match; onDecide: (accept: boolean) => void }) {
  const open = useOpen(match);
  return (
    <Pressable style={styles.card} onPress={open} accessibilityRole="button" accessibilityLabel="Open match">
      <View style={styles.top}>
        <AnonAvatar id={match.id} />
        <View style={styles.who}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Worth meeting</Text>
            {isNew(match) && <Text style={styles.new}>new</Text>}
          </View>
          <Text style={styles.when}>{ago(match.createdAt)}</Text>
        </View>
        <FitBadge match={match} />
      </View>
      <ReasonGroups match={match} />
      <DecisionButtons onDecide={onDecide} />
      <Pressable style={styles.more} onPress={open} hitSlop={8} accessibilityRole="link">
        <Text style={styles.moreText}>Know more</Text>
        <Icon name="chevron" size={14} color={palette.person} />
      </Pressable>
    </Pressable>
  );
}

// Someone you both said yes to: their name and headline are revealed.
export function AcceptedRow({ match }: { match: Match }) {
  const open = useOpen(match);
  const name = match.person?.name ?? "Your match";
  const shared = topShared(match);
  const sub = [match.person?.headline, fitLine(match), shared].filter(Boolean).join(" · ");
  return (
    <Pressable style={styles.row} onPress={open} accessibilityRole="button">
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(name)}</Text>
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{name}</Text>
        <Text style={styles.rowSub} numberOfLines={2}>{sub}</Text>
      </View>
      <Text style={styles.tag}>meet</Text>
    </Pressable>
  );
}

// You said yes, they haven't yet. Their decline is never shown, so this can stay waiting.
export function WaitingRow({ match }: { match: Match }) {
  const open = useOpen(match);
  return (
    <Pressable style={styles.row} onPress={open} accessibilityRole="button">
      <AnonAvatar id={match.id} size={40} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>You said yes</Text>
        <Text style={styles.rowSub}>{`Waiting for them · ${fitLine(match)}`}</Text>
      </View>
      <Text style={styles.tag}>waiting</Text>
    </Pressable>
  );
}

// A match you passed. A pass is final.
export function PassedRow({ match }: { match: Match }) {
  const shared = topShared(match);
  return (
    <View style={[styles.row, styles.passed]}>
      <AnonAvatar id={match.id} size={34} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitleSmall}>{fitLine(match)}</Text>
        <Text style={styles.rowSub}>{[`Passed · ${ago(match.createdAt)}`, shared].filter(Boolean).join(" · ")}</Text>
      </View>
    </View>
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
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  who: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  new: { fontFamily: fonts.mono, fontSize: 10, color: palette.surface, backgroundColor: palette.person, borderRadius: 999, overflow: "hidden", paddingHorizontal: 7, paddingVertical: 1 },
  when: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, marginTop: 2 },
  more: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  moreText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.person },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  passed: { opacity: 0.75, paddingVertical: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.inkSoft, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: palette.surface },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  rowTitleSmall: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  rowSub: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: palette.muted },
  tag: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
});
