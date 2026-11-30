import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";
import type { Profile, ProfileExtras } from "@/linkedin/types";

import { addLanguage, addRole, addStudy, addUnique, datesLabel, toggle, withoutIndex } from "../profile-edits";
import { EVENT_GOALS, MAX_INTERESTS, suggestInterests } from "../suggestions";
import { TextField } from "../ui";
import { AddField, AddPairForm, ItemList, ItemRow, LabeledField, Tag, TagRow } from "./edit-parts";

export type QuestionProps = {
  profile: Profile;
  extras: ProfileExtras;
  onChangeProfile: (profile: Profile) => void;
  onChangeExtras: (extras: ProfileExtras) => void;
};

type Copy = { title: string; lead: string };
type Question = { fromPdf: Copy; byHand: Copy; Body: (props: QuestionProps) => React.JSX.Element };

function detail(parts: (string | null)[]): string | null {
  return parts.filter(Boolean).join(" · ") || null;
}

function SubTitle({ children }: { children: string }) {
  return <Text style={styles.subTitle}>{children}</Text>;
}

function NameQuestion({ profile, onChangeProfile }: QuestionProps) {
  const update = (changes: Partial<Profile>) => onChangeProfile({ ...profile, ...changes });
  return (
    <View style={styles.body}>
      <LabeledField label="Name">
        <TextField value={profile.name ?? ""} onChangeText={(name) => update({ name })} placeholder="Your name" autoComplete="name" />
      </LabeledField>
      <LabeledField label="Bio">
        <TextField value={profile.headline ?? ""} onChangeText={(headline) => update({ headline })} placeholder="What you do" multiline />
      </LabeledField>
    </View>
  );
}

function HistoryQuestion({ profile, onChangeProfile }: QuestionProps) {
  const update = (changes: Partial<Profile>) => onChangeProfile({ ...profile, ...changes });
  return (
    <View style={styles.body}>
      <SubTitle>Work</SubTitle>
      {profile.roles.length > 0 && (
        <ItemList>
          {profile.roles.map((role, index) => (
            <ItemRow
              key={`${role.order}-${role.title}`}
              title={role.title}
              detail={detail([role.company, datesLabel(role.dates, role.current)])}
              last={index === profile.roles.length - 1}
              onRemove={() => update({ roles: withoutIndex(profile.roles, index) })}
            />
          ))}
        </ItemList>
      )}
      <AddPairForm first="Role" second="Company" addLabel="Add role" onAdd={(title, company) => update({ roles: addRole(profile.roles, title, company) })} />
      <SubTitle>Education</SubTitle>
      {profile.studies.length > 0 && (
        <ItemList>
          {profile.studies.map((study, index) => (
            <ItemRow
              key={`${study.order}-${study.school}`}
              title={study.school}
              detail={detail([[study.degree, study.field].filter(Boolean).join(", ") || null, datesLabel(study.dates, study.current)])}
              last={index === profile.studies.length - 1}
              onRemove={() => update({ studies: withoutIndex(profile.studies, index) })}
            />
          ))}
        </ItemList>
      )}
      <AddPairForm first="School" second="Degree" addLabel="Add school" onAdd={(school, degree) => update({ studies: addStudy(profile.studies, school, degree) })} />
    </View>
  );
}

function SkillsQuestion({ profile, onChangeProfile }: QuestionProps) {
  const update = (changes: Partial<Profile>) => onChangeProfile({ ...profile, ...changes });
  return (
    <View style={styles.body}>
      <SubTitle>Skills</SubTitle>
      <TagRow>
        {profile.skills.map((skill, index) => (
          <Tag key={skill} label={skill} removable onPress={() => update({ skills: withoutIndex(profile.skills, index) })} />
        ))}
      </TagRow>
      <AddField placeholder="Add a skill" onAdd={(skill) => update({ skills: addUnique(profile.skills, skill) })} />
      <SubTitle>Languages</SubTitle>
      <TagRow>
        {profile.languages.map((language, index) => (
          <Tag key={language.name} label={language.name} removable onPress={() => update({ languages: withoutIndex(profile.languages, index) })} />
        ))}
      </TagRow>
      <AddField placeholder="Add a language" onAdd={(name) => update({ languages: addLanguage(profile.languages, name) })} />
    </View>
  );
}

function TopicsQuestion({ profile, extras, onChangeExtras }: QuestionProps) {
  const suggestions = useMemo(() => suggestInterests(profile), [profile]);
  const ownTopics = extras.interests.filter((interest) => !suggestions.includes(interest));
  const full = extras.interests.length >= MAX_INTERESTS;
  const toggleTopic = (topic: string) => {
    if (!extras.interests.includes(topic) && full) return;
    onChangeExtras({ ...extras, interests: toggle(extras.interests, topic) });
  };
  return (
    <View style={styles.body}>
      <Text style={styles.hint}>{`${extras.interests.length} of ${MAX_INTERESTS} picked`}</Text>
      <TagRow>
        {suggestions.map((topic) => (
          <Tag key={topic} label={topic} selected={extras.interests.includes(topic)} onPress={() => toggleTopic(topic)} />
        ))}
        {ownTopics.map((topic) => (
          <Tag key={topic} label={topic} selected onPress={() => toggleTopic(topic)} />
        ))}
      </TagRow>
      <AddField
        placeholder={full ? `You picked ${MAX_INTERESTS} topics` : "Add your own topic"}
        editable={!full}
        onAdd={(topic) => onChangeExtras({ ...extras, interests: addUnique(extras.interests, topic) })}
      />
    </View>
  );
}

function GoalsQuestion({ extras, onChangeExtras }: QuestionProps) {
  return (
    <View style={styles.body}>
      <TagRow>
        {EVENT_GOALS.map((goal) => (
          <Tag
            key={goal}
            label={goal}
            selected={extras.goals.includes(goal)}
            onPress={() => onChangeExtras({ ...extras, goals: toggle(extras.goals, goal) })}
          />
        ))}
      </TagRow>
    </View>
  );
}

export const QUESTIONS: Question[] = [
  {
    fromPdf: { title: "Is this you?", lead: "Your name and bio, as we read them from your PDF." },
    byHand: { title: "Who are you?", lead: "Your name and a short bio about what you do." },
    Body: NameQuestion,
  },
  {
    fromPdf: { title: "Where did you work and study?", lead: "Remove anything you don't want in your graph." },
    byHand: { title: "Where did you work and study?", lead: "Add the places that matter to you." },
    Body: HistoryQuestion,
  },
  {
    fromPdf: { title: "What are you good at?", lead: "Your skills and the languages you speak." },
    byHand: { title: "What are you good at?", lead: "Add your skills and the languages you speak." },
    Body: SkillsQuestion,
  },
  {
    fromPdf: { title: "What do you want to talk about?", lead: "Pick the topics you'd like to discuss today." },
    byHand: { title: "What do you want to talk about?", lead: "Pick the topics you'd like to discuss today." },
    Body: TopicsQuestion,
  },
  {
    fromPdf: { title: "Why are you here?", lead: "Pick as many as you like." },
    byHand: { title: "Why are you here?", lead: "Pick as many as you like." },
    Body: GoalsQuestion,
  },
];

const styles = StyleSheet.create({
  body: { gap: 10, marginTop: 20 },
  subTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink, marginTop: 6 },
  hint: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
});
