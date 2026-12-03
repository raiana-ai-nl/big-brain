import { File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";

type State = { changedAt: string | null };

const FILE = new File(Paths.document, "pending-sync.json");
const listeners = new Set<() => void>();
let cache: State | null = null;

function read(): State {
  if (cache) return cache;
  try {
    cache = FILE.exists ? (JSON.parse(FILE.textSync()) as State) : { changedAt: null };
  } catch {
    cache = { changedAt: null };
  }
  return cache;
}

function write(state: State): void {
  cache = state;
  FILE.write(JSON.stringify(state));
  listeners.forEach((listener) => listener());
}

// The person changed their graph on this phone (it is already saved in Relate) and it has not reached Big Brain yet.
// Nothing is sent automatically: the app shows a sync badge until they choose to sync.
export function markGraphChanged(): void {
  write({ changedAt: new Date().toISOString() });
}

// Any successful push sends the whole graph, so whatever changed is on Big Brain now.
export function markGraphSynced(): void {
  if (read().changedAt !== null) write({ changedAt: null });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const changedAt = () => read().changedAt;

// When the graph last changed without being synced, or null when Big Brain is up to date.
export function usePendingSync(): string | null {
  return useSyncExternalStore(subscribe, changedAt);
}
