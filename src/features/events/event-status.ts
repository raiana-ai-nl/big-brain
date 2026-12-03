import { bigBrainPublic } from "@/lib/big-brain-api";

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

export const hottestTopic = (status: EventStatus): string | null => status.topics[0]?.text ?? null;
