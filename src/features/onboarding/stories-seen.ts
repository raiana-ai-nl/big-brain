import { File, Paths } from "expo-file-system";

const FILE = new File(Paths.document, "stories-seen.json");

// Whether this phone already went through the opening stories (finished or skipped). Kept in a file on the
// phone, so signing out doesn't bring them back; reinstalling the app does.
export function haveSeenStories(): boolean {
  try {
    return FILE.exists;
  } catch {
    return false;
  }
}

export function markStoriesSeen(): void {
  try {
    if (!FILE.exists) FILE.write(JSON.stringify({ seenAt: new Date().toISOString() }));
  } catch {
    // Not worth stopping anyone for: the worst case is seeing the stories once more.
  }
}
