import { StyleSheet, Text, View } from "react-native";

import { DuoIcon, type DuoName } from "@/features/home/icons";
import type { Match } from "@/features/home/useMatches";
import { fonts, palette } from "@/features/onboarding/theme";

import { companies, education, similar } from "./match-format";

type Group = { icon: DuoName; label: string; color: string; items: string[] };

function groups(match: Match, detailed: boolean): Group[] {
  const all: Group[] = [
    { icon: "skill", label: detailed ? "Skills you share" : "Skills", color: palette.skill, items: match.sharedSkills },
    { icon: "interest", label: detailed ? "Interests you share" : "Interests", color: palette.interest, items: match.sharedInterests },
    { icon: "interest", label: detailed ? "Similar to yours" : "Similar", color: palette.interest, items: similar(match) },
    { icon: "skill", label: detailed ? "Education you share" : "Education", color: palette.school, items: education(match) },
    { icon: "skill", label: detailed ? "Your companies" : "Companies", color: palette.company, items: companies(match) },
    { icon: "language", label: "Languages", color: palette.interest, items: match.sharedLanguages },
  ];
  return all.filter((group) => group.items.length > 0);
}

export function Chip({ label, color }: { label: string; color: string }) {
  return (
    <View style={styles.chip}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

// What two people share, grouped by kind: skills, interests (meeting topics included), education and languages.
export function ReasonGroups({ match, detailed = false }: { match: Match; detailed?: boolean }) {
  return (
    <View style={styles.groups}>
      {match.description ? <Text style={styles.why}>{match.description}</Text> : null}
      {groups(match, detailed).map((group) => (
        <View key={group.label} style={styles.group}>
          <View style={styles.head}>
            <DuoIcon name={group.icon} size={detailed ? 30 : 24} />
            <Text style={styles.label}>{group.label}</Text>
          </View>
          <View style={styles.chips}>
            {group.items.map((item) => (
              <Chip key={item} label={item} color={group.color} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 10 },
  why: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.ink },
  group: { gap: 6 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 4, paddingLeft: 8, paddingRight: 10 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.inkSoft },
});
