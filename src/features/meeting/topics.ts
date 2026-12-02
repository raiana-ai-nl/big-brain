import { bigBrain } from "@/lib/big-brain-api";

import { publishMeeting } from "./meeting-graph";
import { getMeeting, readTranscript, updateMeeting, type MeetingTopic } from "./meeting-store";

const MAX_ATTEMPTS = 3;

const running = new Set<string>();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type TopicsResponse = { topics: MeetingTopic[]; model: string };

// Asks Big Brain (POST /api/v1/topics/extract, gpt-6-luna) for the meeting's topics, at most 10,
// ranked by depth of discussion first and frequency second. Only for a meeting whose transcript is
// complete; safe to call again (at most one request per meeting at a time). When they are in, the
// meeting goes into the graph and to Big Brain (meeting-graph.ts).
export function extractMeetingTopics(id: string) {
  const meeting = getMeeting(id);
  if (!meeting || meeting.status !== "done" || meeting.topicsStatus === "done" || running.has(id)) return;
  running.add(id);
  void work(id).finally(() => running.delete(id));
}

async function work(id: string) {
  const transcript = readTranscript(id)?.trim() ?? "";
  if (!transcript) {
    updateMeeting(id, (m) => ({ ...m, topics: [], topicsStatus: "done", topicsError: undefined, publishStatus: "pending" }));
    publishMeeting(id);
    return;
  }
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    updateMeeting(id, (m) => ({ ...m, topicsStatus: "extracting", topicsAttempts: attempt, topicsError: undefined }));
    try {
      const { topics } = await bigBrain<TopicsResponse>("POST", "/topics/extract", { transcript });
      updateMeeting(id, (m) => ({
        ...m,
        topics: [...topics].sort((a, b) => a.rank - b.rank),
        topicsStatus: "done",
        publishStatus: "pending",
      }));
      publishMeeting(id);
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const last = attempt === MAX_ATTEMPTS;
      updateMeeting(id, (m) => ({ ...m, topicsStatus: last ? "failed" : "extracting", topicsError: message }));
      if (!last) await wait(3_000 * attempt);
    }
  }
}

// "Retry" after the attempts ran out.
export function retryMeetingTopics(id: string) {
  updateMeeting(id, (m) => ({ ...m, topicsStatus: "pending", topicsError: undefined }));
  extractMeetingTopics(id);
}
