import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import type { Cluster } from "@/features/dashboard/graph-clusters";
import type { NodeKind } from "@/features/dashboard/load-graph";
import { KIND_COLORS } from "@/features/dashboard/ProfileGraph";
import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

type ChipProps = { label: string; count: number; color: string | null; active: boolean; onPress: () => void };
type FiltersProps = { clusters: Cluster[]; total: number; focus: NodeKind | null; onFocus: (kind: NodeKind | null) => void };

function FilterChip({ label, count, color, active, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      {color && <View style={[styles.dot, { backgroundColor: color }]} />}
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
      <Text style={[styles.count, active && styles.chipTextActive]}>{count}</Text>
    </Pressable>
  );
}

export function GraphFilters({ clusters, total, focus, onFocus }: FiltersProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
      <FilterChip label="All" count={total} color={null} active={focus === null} onPress={() => onFocus(null)} />
      {clusters.map(({ kind, name, count }) => (
        <FilterChip key={kind} label={name} count={count} color={KIND_COLORS[kind]} active={focus === kind} onPress={() => onFocus(kind)} />
      ))}
    </ScrollView>
  );
}

export function WholeGraphButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.whole} hitSlop={8} accessibilityRole="button">
      <Icon name="expand" size={14} color={palette.inkSoft} />
      <Text style={styles.wholeText}>Whole graph</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filters: { gap: 8, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4 },
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
  },
  chipActive: { borderColor: palette.ink, backgroundColor: palette.ink },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.inkSoft },
  chipTextActive: { color: palette.surface },
  count: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  dot: { width: 8, height: 8, borderRadius: 4 },
  whole: {
    marginRight: 12,
    marginTop: -2,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
  },
  wholeText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.inkSoft },
});
