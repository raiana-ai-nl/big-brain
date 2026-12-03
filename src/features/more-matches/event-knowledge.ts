import { File, Paths } from "expo-file-system";

import { fetchEventInsights, fetchEventStatus, type CloudWord, type EventInsights, type EventStatus, type TopicLink } from "@/features/events/event-status";

// Every interest and skill at the event with how many people have it (never who), and which topics people have together.
export type EventKnowledge = { interests: CloudWord[]; skills: CloudWord[]; links: TopicLink[]; people: number | null; fetchedAt: string };

const FILE = new File(Paths.document, "event-knowledge.json");

async function orNull<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function saved(): EventKnowledge | null {
  try {
    return FILE.exists ? (JSON.parse(FILE.textSync()) as EventKnowledge) : null;
  } catch {
    return null;
  }
}

// The member lists (GET /interests and /skills); on a server without them, the top 50 of each from the status board.
function pickLists(insights: EventInsights | null, status: EventStatus | null): { interests: CloudWord[]; skills: CloudWord[] } | null {
  if (insights) return { interests: insights.interests, skills: insights.skills };
  if (status) return { interests: status.topics, skills: status.skills };
  return null;
}

// What the event's Braive knows about, for the assistant. Fetched by the app (the assistant never goes online) and kept
// on the phone, so the last copy still works away from the event Wi-Fi. Null when it was never fetched and Braive
// can't be reached.
export async function loadEventKnowledge(): Promise<EventKnowledge | null> {
  const [insights, status] = await Promise.all([orNull(fetchEventInsights), orNull(fetchEventStatus)]);
  const lists = pickLists(insights, status);
  if (!lists) return saved();
  const fresh = { ...lists, links: status?.graph.links ?? [], people: status?.counters.people ?? null, fetchedAt: new Date().toISOString() };
  FILE.write(JSON.stringify(fresh));
  return fresh;
}
