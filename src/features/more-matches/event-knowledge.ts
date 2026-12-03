import { File, Paths } from "expo-file-system";

import { fetchEventStatus, type CloudWord, type EventStatus, type TopicLink } from "@/features/events/event-status";
import { bigBrain } from "@/lib/big-brain-api";

// An interest or skill at the event, and how many different people have it. Never who.
export type ScoredTopic = { key: string; name: string; score: number };

export type EventKnowledge = { interests: ScoredTopic[]; skills: ScoredTopic[]; links: TopicLink[]; fetchedAt: string };

const FILE = new File(Paths.document, "event-knowledge.json");

const scored = (words: CloudWord[]): ScoredTopic[] => words.map((word) => ({ key: word.text, name: word.text, score: word.weight }));

async function statusOrNull(): Promise<EventStatus | null> {
  try {
    return await fetchEventStatus();
  } catch {
    return null;
  }
}

async function fullLists(): Promise<{ interests: ScoredTopic[]; skills: ScoredTopic[] } | null> {
  try {
    const [{ interests }, { skills }] = await Promise.all([
      bigBrain<{ interests: ScoredTopic[] }>("GET", "/interests"),
      bigBrain<{ skills: ScoredTopic[] }>("GET", "/skills"),
    ]);
    return { interests, skills };
  } catch {
    return null;
  }
}

// Every interest and skill from GET /interests and /skills; on a server without them yet, the top 50 of each from the
// public status board.
async function fetchKnowledge(): Promise<EventKnowledge | null> {
  const [lists, status] = await Promise.all([fullLists(), statusOrNull()]);
  const fallback = status && { interests: scored(status.topics), skills: scored(status.skills) };
  const chosen = lists ?? fallback;
  if (!chosen) return null;
  return { ...chosen, links: status?.graph.links ?? [], fetchedAt: new Date().toISOString() };
}

function saved(): EventKnowledge | null {
  try {
    return FILE.exists ? (JSON.parse(FILE.textSync()) as EventKnowledge) : null;
  } catch {
    return null;
  }
}

// What the event's Braive knows about, for the assistant: every interest and skill with its count, and which topics
// people have together. Fetched by the app (the assistant never goes online) and kept on the phone, so the last copy
// still works away from the event Wi-Fi. Null when it was never fetched and Braive can't be reached.
export async function loadEventKnowledge(): Promise<EventKnowledge | null> {
  const fresh = await fetchKnowledge();
  if (!fresh) return saved();
  FILE.write(JSON.stringify(fresh));
  return fresh;
}
