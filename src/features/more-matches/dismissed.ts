import { File, Paths } from "expo-file-system";

import { nameKey } from "@/linkedin/profile-graph";

const FILE = new File(Paths.document, "dismissed-suggestions.json");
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

// Suggestions the person said no to, kept on this phone so the assistant doesn't offer them again.
export function dismissedSuggestions(): Set<string> {
  return new Set(read());
}

export function dismissSuggestion(name: string): void {
  const id = nameKey(name);
  if (!id) return;
  cache = [...new Set([...read(), id])];
  FILE.write(JSON.stringify(cache));
}
