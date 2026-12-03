import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import type { Cluster } from "@/features/dashboard/graph-clusters";
import type { DashboardNode, NodeKind } from "@/features/dashboard/load-graph";
import { KIND_COLORS } from "@/features/dashboard/ProfileGraph";
import { Icon } from "@/features/home/icons";
import { Chip } from "@/features/matches/ReasonGroups";
import { fonts, palette } from "@/features/onboarding/theme";

const SHOWN_CHIPS = 6;
const SHORT_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

const KIND_NAMES: Record<NodeKind, string> = {
  person: "You",
  interest: "Topic",
  target: "Looking for",
  company: "Company",
  school: "School",
  skill: "Skill",
  certification: "Certification",
  award: "Award",
  publication: "Publication",
  language: "Language",
};

function initialOf(name: string | null): string {
  return name?.trim().charAt(0).toUpperCase() || "?";
}

export function pdfDate(readAt: string | null): string {
  return readAt ? `PDF · ${SHORT_DATE.format(new Date(readAt))}` : "PDF";
}

export function MeHeader({ name, headline }: { name: string | null; headline: string | null }) {
  return (
    <View style={styles.header}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initialOf(name)}</Text>
      </View>
      <View style={styles.headerText}>
        <Text style={styles.name}>{name ?? "You"}</Text>
        {headline && <Text style={styles.headline}>{headline}</Text>}
      </View>
    </View>
  );
}

// What a tapped dot is; before any tap, how many things the graph holds.
export function SelectedNode({ node, total, cluster = null }: { node: DashboardNode | null; total: number; cluster?: Cluster | null }) {
  if (!node && cluster) return <Text style={styles.legend}>{`${cluster.name} · ${cluster.count} · tap a dot`}</Text>;
  if (!node) return <Text style={styles.legend}>{`${total} things connected to you · tap a dot`}</Text>;
  return (
    <View style={styles.selected}>
      <Text style={[styles.kind, { color: KIND_COLORS[node.kind] }]}>{KIND_NAMES[node.kind]}</Text>
      <Text style={styles.selectedTitle}>{node.title}</Text>
      {node.lines.map((line, i) => (
        <Text key={i} style={styles.selectedLine}>
          {line}
        </Text>
      ))}
    </View>
  );
}

export function UploadPdfButton({ reading, onPress }: { reading: boolean; onPress: () => void }) {
  return (
    <Pressable style={styles.upload} onPress={onPress} disabled={reading} accessibilityRole="button">
      {reading ? <ActivityIndicator color={palette.ink} /> : <Icon name="upload" size={18} />}
      <Text style={styles.uploadText}>{reading ? "Reading your PDF…" : "Upload a new LinkedIn PDF"}</Text>
    </Pressable>
  );
}

type ListBlockProps = { title: string; items: string[]; color: string; empty: string; onEdit: () => void };

// One list people own (skills, interests, looking for) with its Edit button.
export function ListBlock({ title, items, color, empty, onEdit }: ListBlockProps) {
  const hidden = items.length - SHOWN_CHIPS;
  return (
    <View style={styles.block}>
      <View style={styles.blockHead}>
        <Text style={styles.blockTitle}>
          {title} <Text style={styles.blockCount}>{items.length}</Text>
        </Text>
        <Pressable style={styles.edit} onPress={onEdit} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Edit ${title}`}>
          <Icon name="pen" size={14} />
          <Text style={styles.editText}>Edit</Text>
        </Pressable>
      </View>
      {items.length === 0 ? (
        <Text style={styles.empty}>{empty}</Text>
      ) : (
        <View style={styles.chips}>
          {items.slice(0, SHOWN_CHIPS).map((item) => (
            <Chip key={item} label={item} color={color} />
          ))}
          {hidden > 0 && <Chip label={`+${hidden}`} color={color} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: palette.person, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 20, color: palette.surface },
  headerText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.display, fontSize: 22, color: palette.ink },
  headline: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.muted },
  legend: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, paddingHorizontal: 14, paddingBottom: 12 },
  selected: { gap: 2, paddingHorizontal: 14, paddingBottom: 12 },
  kind: { fontFamily: fonts.mono, fontSize: 11 },
  selectedTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  selectedLine: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  upload: {
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  uploadText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  block: { gap: 10 },
  blockHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  blockTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  blockCount: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  edit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  editText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  empty: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
});
