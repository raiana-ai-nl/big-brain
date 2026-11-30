import { nameKey } from "@/linkedin/profile-graph";
import type { Profile } from "@/linkedin/types";

const FROM_SKILLS = 4;
const SUGGESTION_COUNT = 12;

const GENERAL_TOPICS = [
  "AI agents",
  "Knowledge graphs",
  "Startups",
  "Product design",
  "Healthcare",
  "Regulation",
  "Open source",
  "Data engineering",
  "Fundraising",
  "Career change",
  "Sustainability",
  "Developer tools",
];

export const EVENT_GOALS = ["Hiring", "Looking for a job", "Finding a co-founder", "Learning", "Meeting investors", "Just networking"];

export const MAX_INTERESTS = 10;

// The person's own skills come first, then general topics, without duplicates.
export function suggestInterests(profile: Profile): string[] {
  const seen = new Set<string | null>();
  const unique = (topic: string) => {
    const key = nameKey(topic);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
  return [...profile.skills.slice(0, FROM_SKILLS), ...GENERAL_TOPICS].filter(unique).slice(0, SUGGESTION_COUNT);
}
