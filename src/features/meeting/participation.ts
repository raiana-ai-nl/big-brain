import { getInitialNotification, getMessaging, onMessage, onNotificationOpenedApp } from "@react-native-firebase/messaging";
import { router } from "expo-router";

import { joinBigBrain } from "@/features/big-brain/device";
import { bigBrain } from "@/lib/big-brain-api";
import { ownPerson } from "@/linkedin/own-graph";

import { transaction } from "../../../modules/relate-store";
import { meetingNodeId, participantStatements, personId, publishMeeting, republishMeeting } from "./meeting-graph";
import {
  createJoinedMeeting,
  getMeeting,
  isJoined,
  listMeetings,
  updateMeeting,
  type MeetingOrganiser,
  type MeetingParticipant,
  type MeetingTopic,
} from "./meeting-store";

// Joining a meeting by QR code.
//
// Organiser: registerMeeting() registers the meeting with Big Brain (POST /meetings) and gets the join
// link the QR code shows. When someone joins, Big Brain sends a MEETING_PARTICIPANT_JOINED push (just the
// meeting id); refreshParticipants() then fetches who joined, shows them, and adds them to the graph.
// The meeting screen also refreshes every few seconds, because a push can be late or lost (and the
// simulator may get none).
//
// Participant: the QR link (https://<Big Brain>/join/<meeting id>) redirects to bigbrain://join?meeting=…,
// which opens src/app/join.tsx; joinMeeting() registers this phone and tells Big Brain who joined.
// Once the organiser has synced the meeting, Big Brain sends MEETING_SHARED; fetchSharedMeeting() then
// gets its details and topics (GET /meetings/:id; no transcript), stores it as a joined meeting and
// publishes it: into this phone's graph with the topics as this person's interests, then synced.
// fetchJoinedMeetings() (root layout, on sign-in) catches up on shares whose push was missed.

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const path = (graphId: string) => `/meetings/${encodeURIComponent(graphId)}`;

const registering = new Set<string>();

// Safe to call often: registers once (until it fails), at most one request at a time.
export function registerMeeting(id: string) {
  const meeting = getMeeting(id);
  if (!meeting || isJoined(meeting) || meeting.registerStatus === "done" || meeting.registerStatus === "failed" || registering.has(id)) return;
  registering.add(id);
  void doRegister(id).finally(() => registering.delete(id));
}

export function retryRegisterMeeting(id: string) {
  updateMeeting(id, (m) => ({ ...m, registerStatus: undefined, registerError: undefined }));
  registerMeeting(id);
}

async function doRegister(id: string) {
  updateMeeting(id, (m) => ({ ...m, registerStatus: "registering", registerError: undefined }));
  try {
    const person = await personId();
    const graphId = meetingNodeId(person, id);
    updateMeeting(id, (m) => ({ ...m, graphId }));
    // Registers this phone (and its push token) so Big Brain knows where to send the join pushes.
    await joinBigBrain(person);
    const { joinUrl } = await bigBrain<{ joinUrl: string }>("POST", "/meetings", { meetingId: graphId });
    updateMeeting(id, (m) => ({ ...m, joinUrl, registerStatus: "done" }));
  } catch (error) {
    updateMeeting(id, (m) => ({ ...m, registerStatus: "failed", registerError: message(error) }));
  }
}

const refreshing = new Set<string>();

// Fetches who joined; newcomers are shown on the meeting, added to the graph (Person, ATTENDED,
// MET) and, if the meeting was already pushed to Big Brain, pushed again.
export async function refreshParticipants(id: string): Promise<void> {
  const meeting = getMeeting(id);
  if (!meeting?.graphId || meeting.registerStatus !== "done" || refreshing.has(id)) return;
  refreshing.add(id);
  try {
    const { participants } = await bigBrain<{ participants: MeetingParticipant[] }>("GET", `${path(meeting.graphId)}/participants`);
    const known = new Set((getMeeting(id)?.participants ?? []).map((p) => p.personId));
    const added = participants.filter((p) => !known.has(p.personId));
    if (added.length === 0) return;
    await transaction(participantStatements(await personId(), meeting.graphId, added, new Date().toISOString()));
    updateMeeting(id, (m) => ({ ...m, participants: [...(m.participants ?? []), ...added] }));
    republishMeeting(id);
  } finally {
    refreshing.delete(id);
  }
}

export const meetingByGraphId = (graphId: string) => listMeetings().find((m) => m.graphId === graphId) ?? null;

// Participant side: after scanning, register this phone with its Person and join.
export async function joinMeeting(graphId: string): Promise<void> {
  const me = await ownPerson();
  if (!me) throw new Error("Create your profile first, then scan the code again.");
  const known = meetingByGraphId(graphId);
  if (known && !isJoined(known)) throw new Error("This is your own meeting.");
  await joinBigBrain(me.id);
  await bigBrain("POST", `${path(graphId)}/join`, me.name ? { name: me.name } : {});
}

// A meeting this person joined, as Big Brain shares it once the organiser synced it.
type SharedMeeting = {
  meetingId: string;
  title: string | null;
  startedAt: string | null;
  endedAt: string | null;
  durationMs: number | null;
  languages: string[];
  organiser: MeetingOrganiser;
  joinedAt: string | null;
  topics: (MeetingTopic & { key: string })[];
};

const fetching = new Map<string, Promise<string | null>>();

// Participant side: fetches a shared meeting and stores it (once) as a joined meeting, which is then
// published: saved into the graph with its topics as this person's interests, and synced to Big Brain.
// Returns the local meeting id, or null when it is not shared (yet) or is this phone's own meeting.
export function fetchSharedMeeting(graphId: string): Promise<string | null> {
  const running = fetching.get(graphId);
  if (running) return running;
  const work = (async () => {
    const known = meetingByGraphId(graphId);
    if (known) {
      if (isJoined(known)) publishMeeting(known.id); // retries a publish that did not finish
      return isJoined(known) ? known.id : null;
    }
    const shared = await bigBrain<SharedMeeting>("GET", path(graphId));
    if (!shared.organiser.personId) return null;
    const meeting = createJoinedMeeting({
      title: shared.title ?? "Meeting",
      createdAt: new Date().toISOString(),
      startedAt: shared.startedAt ?? undefined,
      endedAt: shared.endedAt ?? undefined,
      durationMs: shared.durationMs ?? undefined,
      languages: shared.languages,
      topics: shared.topics.map(({ name, rank, frequency, depth }) => ({ name, rank, frequency, depth })),
      graphId,
      organiser: shared.organiser,
      joinedAt: shared.joinedAt ?? undefined,
    });
    publishMeeting(meeting.id);
    return meeting.id;
  })().finally(() => fetching.delete(graphId));
  fetching.set(graphId, work);
  return work;
}

// Catches up on meetings this person joined whose MEETING_SHARED push was missed (or never came, as
// on the simulator). Run once signed in.
export async function fetchJoinedMeetings(): Promise<void> {
  const { meetings } = await bigBrain<{ meetings: { meetingId: string }[] }>("GET", "/meetings/joined");
  for (const { meetingId } of meetings) {
    await fetchSharedMeeting(meetingId).catch((error: unknown) => console.warn("Could not fetch a shared meeting", message(error)));
  }
}

type Push = { data?: Record<string, unknown> } | null;

function pushOf(push: Push): { event: string; meetingId: string } | null {
  const { event, meetingId } = push?.data ?? {};
  return typeof event === "string" && typeof meetingId === "string" ? { event, meetingId } : null;
}

// Organiser: MEETING_PARTICIPANT_JOINED refreshes that meeting's participants. Participant:
// MEETING_SHARED fetches the meeting and adds it to the graph. Tapping either opens the meeting.
// Returns the function that stops listening.
export function watchMeetingPushes(): () => void {
  const messaging = getMessaging();
  // The local meeting id the push is about, after handling it.
  const handle = async (push: Push): Promise<string | null> => {
    const p = pushOf(push);
    if (p?.event === "MEETING_PARTICIPANT_JOINED") {
      const meeting = meetingByGraphId(p.meetingId);
      if (!meeting) return null;
      void refreshParticipants(meeting.id).catch(() => undefined);
      return meeting.id;
    }
    if (p?.event === "MEETING_SHARED") return fetchSharedMeeting(p.meetingId);
    return null;
  };
  const refresh = (push: Push) => void handle(push).catch((error: unknown) => console.warn("Meeting push failed", message(error)));
  const open = (push: Push) =>
    void handle(push)
      .then((id) => id && router.push({ pathname: "/meeting/[id]", params: { id } }))
      .catch((error: unknown) => console.warn("Meeting push failed", message(error)));
  void getInitialNotification(messaging).then(open);
  const stops = [onMessage(messaging, refresh), onNotificationOpenedApp(messaging, open)];
  return () => stops.forEach((stop) => stop());
}
