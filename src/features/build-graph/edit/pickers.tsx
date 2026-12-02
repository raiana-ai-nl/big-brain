import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";

import { addUnique, toggle, withoutIndex } from "../profile-edits";
import { EVENT_GOALS, MAX_INTERESTS, suggestInterests } from "../suggestions";
import { AddField, Tag, TagRow } from "./edit-parts";

type ListProps = { items: string[]; onChange: (items: string[]) => void };

// Skills: tap one to remove it, or type a new one.
export function SkillsPicker({ items, onChange }: ListProps) {
  return (
    <View style={styles.body}>
      <Text style={styles.hint}>{`${items.length} ${items.length === 1 ? "skill" : "skills"}`}</Text>
      <TagRow>
        {items.map((skill, index) => (
          <Tag key={skill} label={skill} removable onPress={() => onChange(withoutIndex(items, index))} />
        ))}
      </TagRow>
      <AddField placeholder="Add a skill" onAdd={(skill) => onChange(addUnique(items, skill))} />
    </View>
  );
}

// Topics to talk about: suggestions from the person's skills and general topics, plus their own, up to a limit.
export function TopicsPicker({ items, skills, onChange }: ListProps & { skills: string[] }) {
  const suggestions = useMemo(() => suggestInterests(skills), [skills]);
  const ownTopics = items.filter((topic) => !suggestions.includes(topic));
  const full = items.length >= MAX_INTERESTS;
  const flip = (topic: string) => {
    if (!items.includes(topic) && full) return;
    onChange(toggle(items, topic));
  };
  return (
    <View style={styles.body}>
      <Text style={styles.hint}>{`${items.length} of ${MAX_INTERESTS} picked`}</Text>
      <TagRow>
        {suggestions.map((topic) => (
          <Tag key={topic} label={topic} selected={items.includes(topic)} onPress={() => flip(topic)} />
        ))}
        {ownTopics.map((topic) => (
          <Tag key={topic} label={topic} selected onPress={() => flip(topic)} />
        ))}
      </TagRow>
      <AddField
        placeholder={full ? `You picked ${MAX_INTERESTS} topics` : "Add your own topic"}
        editable={!full}
        onAdd={(topic) => onChange(addUnique(items, topic))}
      />
    </View>
  );
}

// What the person is looking for at events.
export function GoalsPicker({ items, onChange }: ListProps) {
  return (
    <View style={styles.body}>
      <TagRow>
        {EVENT_GOALS.map((goal) => (
          <Tag key={goal} label={goal} selected={items.includes(goal)} onPress={() => onChange(toggle(items, goal))} />
        ))}
      </TagRow>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10, marginTop: 20 },
  hint: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
});
