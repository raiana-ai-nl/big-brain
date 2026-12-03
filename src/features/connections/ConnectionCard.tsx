import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

import { initialsOf, type Connection } from "./connections";
import { isShared } from "./in-common";

const MAX_CHIPS = 3;
const TIME = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

type Chip = { name: string; color: string; shared: boolean };

// Up to three of their interests and skills, the ones you share first.
function chipsFor(connection: Connection, mine: Set<string>): Chip[] {
  const all = [
    ...connection.interests.map((name) => ({ name, color: palette.interest, shared: isShared(mine, name) })),
    ...connection.skills.map((name) => ({ name, color: palette.skill, shared: isShared(mine, name) })),
  ];
  return [...all.filter((c) => c.shared), ...all.filter((c) => !c.shared)].slice(0, MAX_CHIPS);
}

// One person in the Connections list: who they are, a few of their topics, two lines of their bio, and when you met.
export function ConnectionCard({ connection, mine, onPress }: { connection: Connection; mine: Set<string>; onPress: () => void }) {
  const chips = chipsFor(connection, mine);
  const sharedCount = [...connection.interests, ...connection.skills].filter((name) => isShared(mine, name)).length;
  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${connection.name ?? "Connection"}, open`}>
      <View style={styles.who}>
        <View style={styles.avatar}>
          <Text style={styles.initials}>{initialsOf(connection.name)}</Text>
        </View>
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={1}>
            {connection.name ?? "Someone you met"}
          </Text>
          {connection.headline && (
            <Text style={styles.headline} numberOfLines={1}>
              {connection.headline}
            </Text>
          )}
        </View>
        <Icon name="chevron" size={16} color={palette.muted} />
      </View>
      {chips.length > 0 && (
        <View style={styles.chips}>
          {chips.map((chip, i) => (
            <View key={`${i}:${chip.name}`} style={[styles.chip, chip.shared && styles.chipShared]}>
              <View style={[styles.dot, { backgroundColor: chip.color }]} />
              <Text style={[styles.chipText, chip.shared && styles.chipTextShared]}>{chip.name}</Text>
            </View>
          ))}
        </View>
      )}
      {connection.summary && (
        <Text style={styles.bio} numberOfLines={2}>
          {connection.summary}
        </Text>
      )}
      <View style={styles.met}>
        <Text style={styles.metText}>{connection.metAt ? `met ${TIME.format(new Date(connection.metAt))} · scanned codes` : "scanned codes"}</Text>
        {sharedCount > 0 && <Text style={styles.common}>{`${sharedCount} in common`}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, marginHorizontal: 22, marginBottom: 10, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff" },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: palette.inkSoft, alignItems: "center", justifyContent: "center" },
  initials: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  names: { flex: 1 },
  name: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  headline: { fontFamily: fonts.body, fontSize: 12.5, color: palette.muted, marginTop: 2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 4, paddingLeft: 8, paddingRight: 10 },
  chipShared: { backgroundColor: palette.accentSoft },
  dot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.inkSoft },
  chipTextShared: { color: "#0d7a5e" },
  bio: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18.5, color: palette.inkSoft },
  met: { flexDirection: "row", justifyContent: "space-between" },
  metText: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  common: { fontFamily: fonts.mono, fontSize: 11, color: "#0d7a5e" },
});
