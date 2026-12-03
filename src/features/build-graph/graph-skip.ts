import { File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";

// Accounts on this phone that skipped building their graph during onboarding, so the app opens without one.
const FILE = new File(Paths.document, "graph-skipped.json");
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    cache = FILE.exists ? (JSON.parse(FILE.textSync()) as string[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function skipGraph(uid: string): void {
  cache = [...new Set([...read(), uid])];
  FILE.write(JSON.stringify(cache));
  for (const listener of listeners) listener();
}

export function useSkippedGraph(uid: string | undefined): boolean {
  const skipped = useSyncExternalStore(subscribe, read);
  return uid !== undefined && skipped.includes(uid);
}
