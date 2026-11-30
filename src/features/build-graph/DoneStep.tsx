import { useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";
import type { Profile, ProfileExtras } from "@/linkedin/types";

import { ProfileGraph } from "./ProfileGraph";
import { Lead, Notice, PrimaryButton, Title } from "./ui";

type DoneStepProps = { profile: Profile; extras: ProfileExtras; onDone: () => void };
type Size = { width: number; height: number };

function count(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}

function summary(profile: Profile, extras: ProfileExtras): string {
  const companies = new Set(profile.roles.map((role) => role.company).filter(Boolean)).size;
  return [
    count(companies, "company", "companies"),
    count(profile.studies.length, "school", "schools"),
    count(profile.skills.length, "skill", "skills"),
    count(extras.interests.length, "interest", "interests"),
  ].join(" · ");
}

export function DoneStep({ profile, extras, onDone }: DoneStepProps) {
  const [size, setSize] = useState<Size | null>(null);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <View style={styles.step}>
      <Title>Your graph is ready</Title>
      <Lead>{`${profile.name ?? "You"}, everything below is now in your graph on this phone.`}</Lead>
      <View style={styles.graph} onLayout={onLayout}>
        {size && <ProfileGraph profile={profile} extras={extras} size={size} />}
      </View>
      <Text style={styles.summary}>{summary(profile, extras)}</Text>
      <Notice strong="Saved on this phone." body="Nothing goes to the Big Brain until you join an event." />
      <PrimaryButton label="Done" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1, gap: 12 },
  graph: { flex: 1, minHeight: 240 },
  summary: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, textAlign: "center" },
});
