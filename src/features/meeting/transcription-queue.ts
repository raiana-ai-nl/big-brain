import {
  audioDir,
  chunkFile,
  getMeeting,
  listMeetings,
  transcriptFile,
  updateChunk,
  updateMeeting,
  type Meeting,
} from "./meeting-store";
import { publishMeeting } from "./meeting-graph";
import { extractMeetingTopics } from "./topics";
import { transcribeAudio } from "./transcribe";

const MAX_ATTEMPTS = 3;
const PROMPT_CHARS = 400; // tail of the previous chunk passed as context

const running = new Set<string>();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Starts transcribing a meeting's pending chunks in the background, in order, one at a time.
// Safe to call as often as you like: a meeting has at most one worker.
export function transcribeMeeting(id: string) {
  if (running.has(id)) return;
  running.add(id);
  void work(id);
}

async function work(id: string) {
  for (;;) {
    const meeting = getMeeting(id);
    const next = meeting?.chunks.filter((c) => c.status === "pending").sort((a, b) => a.index - b.index)[0];
    if (!meeting || !next) {
      // No await between finding nothing and leaving, so a chunk added meanwhile always starts a new worker.
      running.delete(id);
      if (meeting) finishIfComplete(meeting);
      return;
    }

    updateChunk(id, next.index, { status: "transcribing", attempts: next.attempts + 1, error: undefined });
    try {
      const file = chunkFile(id, next);
      const { text, languages } = await transcribeAudio(file, previousText(meeting, next.index));
      updateMeeting(id, (m) => ({
        ...m,
        languages: [...new Set([...(m.languages ?? []), ...languages])],
        chunks: m.chunks.map((c) => (c.index === next.index ? { ...c, status: "done", text } : c)),
      }));
      // The audio is only kept until its text is safe on disk.
      if (file.exists) file.delete();
    } catch (error) {
      const failed = next.attempts + 1 >= MAX_ATTEMPTS;
      updateChunk(id, next.index, { status: failed ? "failed" : "pending", error: error instanceof Error ? error.message : String(error) });
      if (!failed) await wait(2_000 * (next.attempts + 1));
    }
  }
}

function previousText(meeting: Meeting, index: number): string | undefined {
  const before = meeting.chunks
    .filter((c) => c.index < index && c.status === "done" && c.text)
    .sort((a, b) => b.index - a.index)[0];
  return before?.text ? before.text.slice(-PROMPT_CHARS) : undefined;
}

// Once recording has stopped and every chunk has its text, the transcript is written, the audio
// folder removed, and the topics are extracted from the whole conversation.
function finishIfComplete(meeting: Meeting) {
  if (meeting.status !== "transcribing" || meeting.chunks.some((c) => c.status !== "done")) return;
  const text = [...meeting.chunks]
    .sort((a, b) => a.index - b.index)
    .map((c) => c.text ?? "")
    .filter(Boolean)
    .join("\n\n");
  transcriptFile(meeting.id).writeSync(text);
  updateMeeting(meeting.id, (m) => ({ ...m, status: "done", topicsStatus: "pending" }));
  const audio = audioDir(meeting.id);
  if (audio.exists) audio.delete();
  extractMeetingTopics(meeting.id);
}

// Gives failed chunks a fresh set of attempts.
export function retryFailedChunks(id: string) {
  updateMeeting(id, (m) => ({
    ...m,
    chunks: m.chunks.map((c) => (c.status === "failed" ? { ...c, status: "pending", attempts: 0 } : c)),
  }));
  transcribeMeeting(id);
}

// At app start: picks up work interrupted by the app closing. A meeting still marked "recording"
// was cut off (its unfinished last chunk is lost); chunks caught mid-request go back in the queue.
export function resumeTranscriptions() {
  for (const meeting of listMeetings()) {
    if (meeting.status === "done") {
      // Topics not extracted yet, or not yet in the graph and Big Brain (the app closed, or it failed): try again.
      if (meeting.topicsStatus !== "done") extractMeetingTopics(meeting.id);
      else if (meeting.publishStatus !== "done") publishMeeting(meeting.id);
      continue;
    }
    if (meeting.status === "ready") continue;
    updateMeeting(meeting.id, (m) => ({
      ...m,
      status: "transcribing",
      endedAt: m.endedAt ?? new Date().toISOString(),
      chunks: m.chunks.map((c) => (c.status === "transcribing" || c.status === "failed" ? { ...c, status: "pending", attempts: 0 } : c)),
    }));
    transcribeMeeting(meeting.id);
  }
}
