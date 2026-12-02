import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import type { DashboardGraph } from "@/features/dashboard/load-graph";
import { Icon } from "@/features/home/icons";
import type { Match } from "@/features/home/useMatches";
import { sharedCount } from "@/features/matches/match-format";
import { Chip } from "@/features/matches/ReasonGroups";
import { mixedColors } from "@/features/matches/SharedGraph";
import { fonts, palette } from "@/features/onboarding/theme";

import { ConnectionGraph } from "./ConnectionGraph";

const SATELLITES = 2;

type Shared = { label: string; color: string };

function sharedItems(match: Match): Shared[] {
  return [
    ...match.sharedSkills.map((label) => ({ label, color: palette.skill })),
    ...match.sharedInterests.map((label) => ({ label, color: palette.interest })),
    ...match.sharedLanguages.map((label) => ({ label, color: palette.interest })),
  ];
}

function theirColors(match: Match): string[] {
  const skills = (match.person?.skills ?? []).filter((skill) => !match.sharedSkills.includes(skill));
  const interests = (match.person?.interests ?? []).filter((interest) => !match.sharedInterests.includes(interest));
  return [...interests.map(() => palette.interest), ...skills.map(() => palette.skill)].slice(0, SATELLITES);
}

const initialOf = (name: string | null | undefined) => name?.trim().charAt(0).toUpperCase() || "?";

type Props = { match: Match; mine: DashboardGraph | null | undefined; top: number; onBack: () => void; onInfo: () => void };

// The top of a chat: you and them joined by what you share, who they are, and everything you have in common.
export function ChatHeader({ match, mine, top, onBack, onInfo }: Props) {
  const shared = sharedItems(match);
  const count = sharedCount(match);
  return (
    <View style={[styles.head, { paddingTop: top }]}>
      <View style={styles.bar}>
        <Pressable onPress={onBack} style={styles.round} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
          <View style={styles.flip}>
            <Icon name="chevron" size={18} />
          </View>
        </Pressable>
        <Pressable onPress={onInfo} accessibilityRole="button" accessibilityLabel="Open the match">
          <ConnectionGraph
            shared={shared.map((item) => item.color)}
            mine={mine ? mixedColors(mine, SATELLITES) : []}
            theirs={theirColors(match)}
            myInitial={initialOf(mine?.nodes[0]?.title)}
            theirInitial={initialOf(match.person?.name)}
          />
        </Pressable>
        <Pressable onPress={onInfo} style={[styles.round, styles.tint]} hitSlop={8} accessibilityRole="button" accessibilityLabel="Match details">
          <Icon name="info" size={18} />
        </Pressable>
      </View>
      <View style={styles.person}>
        <Text style={styles.name} numberOfLines={1}>{match.person?.name ?? "Your match"}</Text>
        {match.person?.headline ? <Text style={styles.bio} numberOfLines={1}>{match.person.headline}</Text> : null}
      </View>
      {count > 0 && (
        <View style={styles.common}>
          <Text style={styles.commonLabel}>{`${count} in common`}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
            {shared.map((item) => (
              <Chip key={`${item.color}${item.label}`} label={item.label} color={item.color} />
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { backgroundColor: palette.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line, paddingBottom: 12, gap: 8 },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  round: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  tint: { backgroundColor: "#f1f3f7" },
  flip: { transform: [{ scaleX: -1 }] },
  person: { alignItems: "center", paddingHorizontal: 20 },
  name: { fontFamily: fonts.display, fontSize: 18, color: palette.ink },
  bio: { fontFamily: fonts.body, fontSize: 12.5, color: palette.muted, marginTop: 2 },
  common: { flexDirection: "row", alignItems: "center", gap: 8 },
  commonLabel: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, paddingLeft: 16 },
  chipScroll: { flex: 1 },
  chips: { gap: 6, paddingRight: 16 },
});
