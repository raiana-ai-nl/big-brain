import { File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";

export type MeetupDecision = "GOING" | "NOT_GOING";

type Decisions = Record<string, MeetupDecision>;

const FILE = new File(Paths.document, "meetup-decisions.json");
const listeners = new Set<() => void>();
let cache: Decisions | null = null;

function read(): Decisions {
  if (cache) return cache;
  try {
    cache = FILE.exists ? (JSON.parse(FILE.textSync()) as Decisions) : {};
  } catch {
    cache = {};
  }
  return cache;
}

// Whether you'll go to a table is kept on this phone: the server has no yes/no step for meetups yet.
// When it gets one, setMeetupDecision also posts the decision, the way matches do.
export function setMeetupDecision(meetupId: string, decision: MeetupDecision): void {
  cache = { ...read(), [meetupId]: decision };
  FILE.write(JSON.stringify(cache));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMeetupDecisions(): Decisions {
  return useSyncExternalStore(subscribe, read);
}
