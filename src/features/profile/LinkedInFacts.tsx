import { StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";
import type { StudyFact, WorkFact } from "@/linkedin/my-profile";

export type Facts = { roles: WorkFact[]; studies: StudyFact[]; languages: string[] };

type Row = { key: string; kind: string; color: string; title: string; detail: string | null };

function join(parts: (string | null)[], separator: string): string | null {
  return parts.filter(Boolean).join(separator) || null;
}

function moreRoles(count: number): Row[] {
  if (count <= 0) return [];
  return [{ key: "more-roles", kind: "work", color: palette.company, title: `+${count} more ${count === 1 ? "role" : "roles"}`, detail: null }];
}

function rowsOf({ roles, studies, languages }: Facts, maxRoles: number): Row[] {
  return [
    ...roles.slice(0, maxRoles).map((role, i) => ({
      key: `role-${i}`,
      kind: "work",
      color: palette.company,
      title: join([role.title, role.company], " · ") ?? "Role",
      detail: role.dates ?? (role.current ? "Current" : null),
    })),
    ...moreRoles(roles.length - maxRoles),
    ...studies.map((study, i) => ({
      key: `study-${i}`,
      kind: "education",
      color: palette.school,
      title: study.school,
      detail: join([study.degree, study.field], ", "),
    })),
    ...(languages.length > 0 ? [{ key: "languages", kind: "languages", color: palette.muted, title: languages.join(", "), detail: null }] : []),
  ];
}

// Work, education and languages as read from the LinkedIn PDF. Read-only: a new PDF changes them.
export function LinkedInFacts({ facts, showKinds = true, maxRoles = Infinity }: { facts: Facts; showKinds?: boolean; maxRoles?: number }) {
  return (
    <View>
      {rowsOf(facts, maxRoles).map((row) => (
        <View key={row.key} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: row.color }]} />
          <View style={styles.text}>
            {showKinds && <Text style={styles.kind}>{row.kind}</Text>}
            <Text style={styles.title}>{row.title}</Text>
            {row.detail && <Text style={styles.detail}>{row.detail}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  text: { flex: 1, gap: 1 },
  kind: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.muted },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  detail: { fontFamily: fonts.body, fontSize: 12.5, color: palette.muted },
});
