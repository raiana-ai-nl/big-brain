import { bigBrain, bigBrainPublic } from "@/lib/big-brain-api";

export type CloudWord = { text: string; weight: number };
export type TopicLink = { source: string; target: string; meetings: number; people: number };

export type StatusCounters = { people: number; meetings: number; topicsDiscussed: number; matches: number };

// The event's live board as Big Brain sends it (GET /status.json, open, aggregate only: never who has what).
export type EventStatus = {
  generatedAt: string;
  counters: StatusCounters;
  topics: CloudWord[];
  skills: CloudWord[];
  graph: { nodes: CloudWord[]; links: TopicLink[] };
};

const STATUS_PATH = "/status.json";

export const fetchEventStatus = () => bigBrainPublic<EventStatus>(STATUS_PATH);

// What a signed-in member gets on top: every interest and skill scored by people, and their own match count.
export type EventInsights = { interests: CloudWord[]; skills: CloudWord[]; myMatches: number };

type ScoredTopic = { key: string; name: string; score: number };
const toWords = (topics: ScoredTopic[]): CloudWord[] => topics.map((t) => ({ text: t.name, weight: t.score }));

export async function fetchEventInsights(): Promise<EventInsights> {
  const [interests, skills, count] = await Promise.all([
    bigBrain<{ interests: ScoredTopic[] }>("GET", "/interests"),
    bigBrain<{ skills: ScoredTopic[] }>("GET", "/skills"),
    bigBrain<{ total: number }>("GET", "/matches/count"),
  ]);
  return { interests: toWords(interests.interests), skills: toWords(skills.skills), myMatches: count.total };
}

// The board with a member's insights laid over it; without them it is the open board as it came.
export function withInsights(status: EventStatus, insights: EventInsights | null): EventStatus {
  if (!insights) return status;
  return { ...status, topics: insights.interests, skills: insights.skills, counters: { ...status.counters, matches: insights.myMatches } };
}

export const hottestTopic = (status: EventStatus): string | null => status.topics[0]?.text ?? null;
