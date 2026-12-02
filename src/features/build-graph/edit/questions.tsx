import { StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";
import { LinkedInFacts } from "@/features/profile/LinkedInFacts";
import type { Profile, ProfileExtras } from "@/linkedin/types";

import { GoalsPicker, SkillsPicker, TopicsPicker } from "./pickers";

export type QuestionProps = {
  profile: Profile;
  extras: ProfileExtras;
  onChangeProfile: (profile: Profile) => void;
  onChangeExtras: (extras: ProfileExtras) => void;
};

type Question = { title: string; lead: string; Body: (props: QuestionProps) => React.JSX.Element };

function initialOf(name: string | null): string {
  return name?.trim().charAt(0).toUpperCase() || "?";
}

function CheckQuestion({ profile }: QuestionProps) {
  const facts = { roles: profile.roles, studies: profile.studies, languages: profile.languages.map((language) => language.name) };
  return (
    <View style={styles.body}>
      <View style={styles.card}>
        <View style={styles.who}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initialOf(profile.name)}</Text>
          </View>
          <View style={styles.whoText}>
            <Text style={styles.name}>{profile.name ?? "Your profile"}</Text>
            {profile.headline && <Text style={styles.headline}>{profile.headline}</Text>}
          </View>
        </View>
        <LinkedInFacts facts={facts} />
      </View>
      <View style={styles.note}>
        <Icon name="lock" size={15} color={palette.muted} />
        <Text style={styles.noteText}>
          Work, education and languages come from LinkedIn. To change them, update LinkedIn and upload a new PDF later from the Me tab.
        </Text>
      </View>
    </View>
  );
}

function SkillsQuestion({ profile, onChangeProfile }: QuestionProps) {
  return <SkillsPicker items={profile.skills} onChange={(skills) => onChangeProfile({ ...profile, skills })} />;
}

function TopicsQuestion({ profile, extras, onChangeExtras }: QuestionProps) {
  return <TopicsPicker items={extras.interests} skills={profile.skills} onChange={(interests) => onChangeExtras({ ...extras, interests })} />;
}

function GoalsQuestion({ extras, onChangeExtras }: QuestionProps) {
  return <GoalsPicker items={extras.goals} onChange={(goals) => onChangeExtras({ ...extras, goals })} />;
}

export const QUESTIONS: Question[] = [
  { title: "Is this you?", lead: "This is what we read from your PDF.", Body: CheckQuestion },
  { title: "What are you good at?", lead: "We found these skills on your LinkedIn. Remove any you don't want, or add your own.", Body: SkillsQuestion },
  { title: "What do you want to talk about?", lead: "Pick the topics you'd like to discuss at events.", Body: TopicsQuestion },
  { title: "What are you looking for?", lead: "Pick as many as you like. Your matches use this too.", Body: GoalsQuestion },
];

const styles = StyleSheet.create({
  body: { gap: 12, marginTop: 20 },
  card: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, padding: 14, gap: 12 },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: palette.person, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 17, color: palette.surface },
  whoText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.display, fontSize: 18, color: palette.ink },
  headline: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.muted },
  note: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: palette.muted },
});
