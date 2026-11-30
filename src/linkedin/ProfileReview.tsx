import { useHeaderHeight } from "expo-router/react-navigation";
import type { ReactNode } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Dates, Profile } from "./types";

type Props = { profile: Profile; saving: boolean; onSave: () => void; onCancel: () => void };

// Shows what was read from the PDF, before anything is stored. Test screen until the real interface lands.
export function ProfileReview({ profile, saving, onSave, onCancel }: Props) {
  const unparsed = Object.keys(profile.unparsed);
  // The header is translucent and sits on top of the screen: start the content below it.
  const headerHeight = useHeaderHeight();
  return (
    <View style={styles.screen}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[styles.content, { paddingTop: headerHeight + 16 }]}
        scrollIndicatorInsets={{ top: headerHeight }}
      >
        <Text style={styles.name}>{profile.name ?? "No name found"}</Text>
        <Field label="Headline" value={profile.headline} />
        <Field label="Location" value={profile.location} />
        <Field label="Email" value={profile.email} />
        <Field label="LinkedIn" value={profile.linkedinUrl} />
        <Field label="Other contacts" value={profile.otherContacts.join("\n") || null} />
        {/* The PDF wraps the summary into lines; show it as running text. */}
        <Field label="Summary" value={profile.summary?.replace(/\n/g, " ") ?? null} />

        <Section title="Experience" count={profile.roles.length}>
          {profile.roles.map((role) => (
            <View key={role.order} style={styles.item}>
              <Text style={styles.itemTitle}>{role.title}</Text>
              <Text>{[role.company, period(role), role.location].filter(Boolean).join(" · ")}</Text>
              {role.description ? <Text style={styles.muted}>{role.description}</Text> : null}
            </View>
          ))}
        </Section>

        <Section title="Education" count={profile.studies.length}>
          {profile.studies.map((study) => (
            <View key={study.order} style={styles.item}>
              <Text style={styles.itemTitle}>{study.school}</Text>
              <Text>{[study.degree, study.field, period(study)].filter(Boolean).join(" · ")}</Text>
            </View>
          ))}
        </Section>

        <List title="Skills" items={profile.skills} />
        <List
          title="Languages"
          items={profile.languages.map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name))}
        />
        <List title="Certifications" items={profile.certifications} />
        <List title="Honors and awards" items={profile.honors} />
        <List title="Publications" items={profile.publications} />
        <List title="Patents" items={profile.patents} />
        {unparsed.length > 0 ? (
          <Text style={styles.muted}>Sections not added to the graph: {unparsed.join(", ")}</Text>
        ) : null}
      </ScrollView>

      <View style={styles.actions}>
        <Button title="Cancel" onPress={onCancel} disabled={saving} />
        <Button title={saving ? "Creating graph…" : "Create graph"} onPress={onSave} disabled={saving || !profile.id} />
      </View>
    </View>
  );
}

function period({ start, end, current }: Dates): string | null {
  if (!start && !end) return null;
  return `${start ?? "?"} → ${current ? "now" : (end ?? "?")}`;
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>
        {title} ({count})
      </Text>
      {children}
    </View>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <Section title={title} count={items.length}>
      {items.map((item) => (
        <Text key={item}>• {item}</Text>
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignSelf: "stretch" },
  content: { padding: 16, gap: 8 },
  name: { fontSize: 22, fontWeight: "600" },
  field: { gap: 2 },
  label: { fontSize: 12, opacity: 0.6 },
  section: { marginTop: 12, gap: 6 },
  sectionTitle: { fontSize: 16, fontWeight: "600" },
  item: { gap: 2 },
  itemTitle: { fontWeight: "600" },
  muted: { opacity: 0.6 },
  actions: { flexDirection: "row", justifyContent: "space-around", padding: 12, paddingBottom: 28 },
});
