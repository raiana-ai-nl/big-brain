import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";
import type { Profile, ProfileExtras } from "@/linkedin/types";

import { addUnique, toggle } from "./profile-edits";
import { EVENT_GOALS, MAX_INTERESTS, suggestInterests } from "./suggestions";
import { Chip, ChipRow, ErrorText, Lead, PrimaryButton, SecondaryButton, SectionTitle, StepHeader, TextField, Title } from "./ui";

type InterestsStepProps = {
  profile: Profile;
  extras: ProfileExtras;
  saving: boolean;
  error: string | null;
  onChange: (extras: ProfileExtras) => void;
  onSave: () => void;
  onSkip: () => void;
};

export function InterestsStep({ profile, extras, saving, error, onChange, onSave, onSkip }: InterestsStepProps) {
  const [custom, setCustom] = useState("");
  const suggestions = useMemo(() => suggestInterests(profile), [profile]);
  const ownTopics = extras.interests.filter((interest) => !suggestions.includes(interest));
  const full = extras.interests.length >= MAX_INTERESTS;

  const toggleInterest = (topic: string) => {
    const selected = extras.interests.includes(topic);
    if (!selected && full) return;
    onChange({ ...extras, interests: toggle(extras.interests, topic) });
  };

  const addCustom = () => {
    if (!full) onChange({ ...extras, interests: addUnique(extras.interests, custom) });
    setCustom("");
  };

  return (
    <View style={styles.step}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <StepHeader step={3} label="YOUR INTERESTS" />
        <Title>What do you want to talk about?</Title>
        <Lead>Pick the topics you would like to discuss today. We use them to suggest people you should meet.</Lead>

        <SectionTitle>{`TOPICS · ${extras.interests.length} OF ${MAX_INTERESTS}`}</SectionTitle>
        <ChipRow>
          {suggestions.map((topic) => (
            <Chip
              key={topic}
              label={topic}
              color={palette.interest}
              selected={extras.interests.includes(topic)}
              onPress={() => toggleInterest(topic)}
            />
          ))}
          {ownTopics.map((topic) => (
            <Chip key={topic} label={topic} color={palette.interest} selected onPress={() => toggleInterest(topic)} />
          ))}
        </ChipRow>
        <View style={styles.addField}>
          <TextField
            value={custom}
            onChangeText={setCustom}
            placeholder={full ? "You picked 10 topics" : "Add your own topic"}
            editable={!full}
            returnKeyType="done"
            onSubmitEditing={addCustom}
            blurOnSubmit={false}
          />
        </View>

        <SectionTitle>WHAT BRINGS YOU HERE?</SectionTitle>
        <ChipRow>
          {EVENT_GOALS.map((goal) => (
            <Chip
              key={goal}
              label={goal}
              selected={extras.goals.includes(goal)}
              onPress={() => onChange({ ...extras, goals: toggle(extras.goals, goal) })}
            />
          ))}
        </ChipRow>
        <Text style={styles.hint}>Pick as many as you like. You can change this later.</Text>
      </ScrollView>
      <View style={styles.footer}>
        <ErrorText>{error}</ErrorText>
        <PrimaryButton label="Save to my graph" onPress={onSave} busy={saving} />
        <SecondaryButton label="Skip for now" onPress={onSkip} disabled={saving} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingBottom: 24 },
  addField: { marginTop: 10 },
  hint: { fontFamily: fonts.body, fontSize: 12, color: palette.muted, marginTop: 10 },
  footer: { gap: 8, paddingTop: 12 },
});
