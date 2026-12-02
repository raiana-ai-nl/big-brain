import { palette } from "@/features/onboarding/theme";
import { nameKey } from "@/linkedin/profile-graph";
import type { Profile, ProfileExtras } from "@/linkedin/types";

const PERSON_NODE = 1;

function distinct(names: (string | null)[]): number {
  return new Set(names.map(nameKey).filter(Boolean)).size;
}

function repeat(color: string, count: number): string[] {
  return Array.from({ length: count }, () => color);
}

// One color per node, in the order the questions add them: what the PDF says, then skills, then topics, then goals.
export function graphNodeColors(profile: Profile, extras: ProfileExtras, questionsAnswered: number): string[] {
  const groups = [
    [
      ...repeat(palette.company, distinct(profile.roles.map((role) => role.company))),
      ...repeat(palette.school, distinct(profile.studies.map((study) => study.school))),
      ...repeat(palette.muted, profile.languages.length),
    ],
    repeat(palette.skill, profile.skills.length),
    repeat(palette.interest, extras.interests.length),
    repeat(palette.inkSoft, extras.goals.length),
  ];
  return groups.slice(0, questionsAnswered + 1).flat();
}

export function graphNodeCount(colors: string[]): number {
  return PERSON_NODE + colors.length;
}
