import { Directory, File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";

// Meetings live as files in the app's document directory, one folder each:
//   meetings/<id>/meeting.json    the record below (chunks with their transcribed text)
//   meetings/<id>/audio/*.m4a     recorded chunks, deleted once transcribed (temporary)
//   meetings/<id>/transcript.txt  the full transcript, written when every chunk is done (permanent)
// The transcript and audio stay in these files. Once the topics are known, meeting-graph.ts adds the
// meeting's metadata and topics to the Relate graph (a Meeting node, Interests) and pushes it to Big Brain.

export type ChunkStatus = "pending" | "transcribing" | "done" | "failed";
export type MeetingChunk = {
  index: number;
  file: string; // name inside the meeting's audio folder
  offsetMs: number; // where the chunk starts in the meeting
  durationMs: number;
  status: ChunkStatus;
  attempts: number;
  text?: string;
  error?: string;
};

// A subject of conversation, ranked by Big Brain (gpt-6-luna): depth of discussion first, then frequency.
export type MeetingTopic = { name: string; rank: number; frequency: number; depth: number };
// Extracted once, after the meeting has stopped and its transcript is complete.
export type TopicsStatus = "pending" | "extracting" | "done" | "failed";

// After the topics: the meeting is saved into the phone's graph and pushed to Big Brain.
export type PublishStatus = "pending" | "publishing" | "done" | "failed";

// Someone who joined by scanning the meeting's QR code (from Big Brain, GET /meetings/:id/participants).
export type MeetingParticipant = { personId: string; name: string | null; joinedAt: string };
// Registering the meeting with Big Brain gives the join link the QR code shows.
export type RegisterStatus = "registering" | "done" | "failed";

// Who organised a meeting this phone joined (and did not record). Set only on joined meetings.
export type MeetingOrganiser = { personId: string; name: string | null };

// ready: created, not recorded yet · recording · transcribing: recording stopped, chunks outstanding · done: transcript saved
export type MeetingStatus = "ready" | "recording" | "transcribing" | "done";
export type Meeting = {
  id: string;
  title: string;
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
  status: MeetingStatus;
  chunks: MeetingChunk[];
  languages?: string[];
  topics?: MeetingTopic[];
  topicsStatus?: TopicsStatus;
  topicsAttempts?: number;
  topicsError?: string;
  // The Meeting node's id in the graph: "<personId>:meeting:<id>". Also its id in Big Brain and in the QR code.
  graphId?: string;
  joinUrl?: string;
  registerStatus?: RegisterStatus;
  registerError?: string;
  participants?: MeetingParticipant[];
  publishStatus?: PublishStatus;
  publishError?: string;
  publishedAt?: string;
  // Joined meetings (participation.ts): recorded on the organiser's phone, fetched from Big Brain once
  // the organiser shared them. They have no chunks, transcript or QR code; only details and topics.
  organiser?: MeetingOrganiser;
  joinedAt?: string;
  durationMs?: number;
};

export const isJoined = (meeting: Meeting) => !!meeting.organiser;

const ROOT = new Directory(Paths.document, "meetings");
const cache = new Map<string, Meeting | null>();
const listeners = new Set<() => void>();

export const meetingDir = (id: string) => new Directory(ROOT, id);
export const audioDir = (id: string) => new Directory(meetingDir(id), "audio");
export const chunkFile = (id: string, chunk: MeetingChunk) => new File(audioDir(id), chunk.file);
export const transcriptFile = (id: string) => new File(meetingDir(id), "transcript.txt");
const recordFile = (id: string) => new File(meetingDir(id), "meeting.json");

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function notify() {
  for (const listener of listeners) listener();
}

// Writes to a temporary file first so a crash mid-write never leaves a half-written record.
function persist(meeting: Meeting) {
  const tmp = new File(meetingDir(meeting.id), "meeting.json.tmp");
  tmp.writeSync(JSON.stringify(meeting, null, 2));
  tmp.moveSync(recordFile(meeting.id), { overwrite: true });
}

export function getMeeting(id: string): Meeting | null {
  if (!cache.has(id)) {
    const file = recordFile(id);
    cache.set(id, file.exists ? (JSON.parse(file.textSync()) as Meeting) : null);
  }
  return cache.get(id) ?? null;
}

// The single way to change a meeting: applied in memory and written to disk synchronously, so the
// recorder and the transcription queue never overwrite each other's changes.
export function updateMeeting(id: string, change: (meeting: Meeting) => Meeting): Meeting {
  const current = getMeeting(id);
  if (!current) throw new Error(`Meeting ${id} not found`);
  const next = change(current);
  persist(next);
  cache.set(id, next);
  notify();
  return next;
}

export function updateChunk(id: string, index: number, change: Partial<MeetingChunk>): Meeting {
  return updateMeeting(id, (m) => ({
    ...m,
    chunks: m.chunks.map((c) => (c.index === index ? { ...c, ...change } : c)),
  }));
}

export function createMeeting(): Meeting {
  const now = new Date();
  const meeting: Meeting = {
    id: newId(),
    title: `Meeting ${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
    createdAt: now.toISOString(),
    status: "ready",
    chunks: [],
  };
  audioDir(meeting.id).create({ intermediates: true, idempotent: true });
  persist(meeting);
  cache.set(meeting.id, meeting);
  notify();
  return meeting;
}

// A meeting this phone joined, as Big Brain shares it: already transcribed and with its topics, so it
// only needs to go into the graph (publishStatus pending; meeting-graph.ts publishes it).
export function createJoinedMeeting(details: Omit<Meeting, "id" | "status" | "chunks" | "topicsStatus" | "publishStatus">): Meeting {
  const meeting: Meeting = { ...details, id: newId(), status: "done", chunks: [], topicsStatus: "done", publishStatus: "pending" };
  meetingDir(meeting.id).create({ intermediates: true, idempotent: true });
  persist(meeting);
  cache.set(meeting.id, meeting);
  notify();
  return meeting;
}

// Moves a finished recording file into the meeting and queues it for transcription (pending).
export function addRecordedChunk(id: string, recording: File, chunk: Omit<MeetingChunk, "file" | "status" | "attempts">): Meeting {
  const name = `chunk-${String(chunk.index).padStart(4, "0")}${recording.extension || ".m4a"}`;
  recording.moveSync(new File(audioDir(id), name), { overwrite: true });
  return updateMeeting(id, (m) => ({
    ...m,
    chunks: [...m.chunks.filter((c) => c.index !== chunk.index), { ...chunk, file: name, status: "pending", attempts: 0 }],
  }));
}

export function listMeetings(): Meeting[] {
  if (!ROOT.exists) return [];
  return ROOT.list()
    .filter((entry): entry is Directory => entry instanceof Directory)
    .map((dir) => getMeeting(dir.name))
    .filter((m): m is Meeting => m !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function readTranscript(id: string): string | null {
  const file = transcriptFile(id);
  return file.exists ? file.textSync() : null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Re-renders when the meeting changes (new chunk, chunk transcribed, status change).
export function useMeeting(id: string): Meeting | null {
  return useSyncExternalStore(subscribe, () => getMeeting(id));
}

let listSnapshot: Meeting[] = [];
let listVersion = -1;
let version = 0;
listeners.add(() => {
  version += 1;
});

export function useMeetings(): Meeting[] {
  return useSyncExternalStore(subscribe, () => {
    if (listVersion !== version) {
      listSnapshot = listMeetings();
      listVersion = version;
    }
    return listSnapshot;
  });
}
