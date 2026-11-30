import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";
import type { Profile } from "@/linkedin/types";

import { addLanguage, addUnique, datesLabel, withoutIndex } from "./profile-edits";
import { Chip, ChipRow, Lead, PrimaryButton, SecondaryButton, SectionTitle, StepHeader, TextField, Title } from "./ui";

type ReviewStepProps = {
  profile: Profile;
  onChange: (profile: Profile) => void;
  onChooseAnother: () => void;
  onNext: () => void;
};

function ItemCard({ title, lines, onRemove }: { title: string; lines: (string | null)[]; onRemove: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{title}</Text>
        {lines.filter(Boolean).map((line) => (
          <Text key={line} style={styles.cardLine}>
            {line}
          </Text>
        ))}
      </View>
      <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${title}`}>
        <Text style={styles.remove}>Remove</Text>
      </Pressable>
    </View>
  );
}

function AddField({ placeholder, onAdd }: { placeholder: string; onAdd: (value: string) => void }) {
  const [value, setValue] = useState("");
  const submit = () => {
    onAdd(value);
    setValue("");
  };
  return <TextField value={value} onChangeText={setValue} placeholder={placeholder} returnKeyType="done" onSubmitEditing={submit} blurOnSubmit={false} />;
}

function Empty({ children }: { children: string }) {
  return <Text style={styles.empty}>{children}</Text>;
}

export function ReviewStep({ profile, onChange, onChooseAnother, onNext }: ReviewStepProps) {
  const update = (changes: Partial<Profile>) => onChange({ ...profile, ...changes });
  const hasName = Boolean(profile.name?.trim());

  return (
    <View style={styles.step}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <StepHeader step={2} label="CHECK YOUR PROFILE" />
        <Title>Is this you?</Title>
        <Lead>{"Here's what we found in your PDF. Fix anything we got wrong, and remove what you don't want in your graph."}</Lead>

        <SectionTitle>NAME</SectionTitle>
        <TextField value={profile.name ?? ""} onChangeText={(name) => update({ name })} placeholder="Your name" autoComplete="name" />
        <SectionTitle>HEADLINE</SectionTitle>
        <TextField value={profile.headline ?? ""} onChangeText={(headline) => update({ headline })} placeholder="What you do" multiline />

        <SectionTitle>{`EXPERIENCE · ${profile.roles.length}`}</SectionTitle>
        {profile.roles.length === 0 && <Empty>No roles found.</Empty>}
        {profile.roles.map((role, index) => (
          <ItemCard
            key={`${role.order}-${role.title}`}
            title={role.title}
            lines={[role.company, datesLabel(role.dates, role.current)]}
            onRemove={() => update({ roles: withoutIndex(profile.roles, index) })}
          />
        ))}

        <SectionTitle>{`EDUCATION · ${profile.studies.length}`}</SectionTitle>
        {profile.studies.length === 0 && <Empty>No education found.</Empty>}
        {profile.studies.map((study, index) => (
          <ItemCard
            key={`${study.order}-${study.school}`}
            title={study.school}
            lines={[[study.degree, study.field].filter(Boolean).join(", ") || null, datesLabel(study.dates, study.current)]}
            onRemove={() => update({ studies: withoutIndex(profile.studies, index) })}
          />
        ))}

        <SectionTitle>{`SKILLS · ${profile.skills.length}`}</SectionTitle>
        <ChipRow>
          {profile.skills.map((skill, index) => (
            <Chip key={skill} label={skill} onRemove={() => update({ skills: withoutIndex(profile.skills, index) })} />
          ))}
        </ChipRow>
        <View style={styles.addField}>
          <AddField placeholder="Add a skill" onAdd={(skill) => update({ skills: addUnique(profile.skills, skill) })} />
        </View>

        <SectionTitle>{`LANGUAGES · ${profile.languages.length}`}</SectionTitle>
        <ChipRow>
          {profile.languages.map((language, index) => (
            <Chip
              key={language.name}
              label={language.name}
              onRemove={() => update({ languages: withoutIndex(profile.languages, index) })}
            />
          ))}
        </ChipRow>
        <View style={styles.addField}>
          <AddField placeholder="Add a language" onAdd={(name) => update({ languages: addLanguage(profile.languages, name) })} />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Looks good" onPress={onNext} disabled={!hasName} />
        <SecondaryButton label="Choose another file" onPress={onChooseAnother} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingBottom: 24 },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  cardLine: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  remove: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.school },
  empty: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
  addField: { marginTop: 10 },
  footer: { gap: 8, paddingTop: 12 },
});
