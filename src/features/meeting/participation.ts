import { getInitialNotification, getMessaging, onMessage, onNotificationOpenedApp } from "@react-native-firebase/messaging";
import { router } from "expo-router";

import { joinBigBrain } from "@/features/big-brain/device";
import { bigBrain } from "@/lib/big-brain-api";
import { ownPerson } from "@/linkedin/own-graph";

import { transaction } from "../../../modules/relate-store";
import { meetingNodeId, participantStatements, personId, republishMeeting } from "./meeting-graph";
import { getMeeting, listMeetings, updateMeeting, type MeetingParticipant } from "./meeting-store";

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

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const path = (graphId: string) => `/meetings/${encodeURIComponent(graphId)}`;

const registering = new Set<string>();

// Safe to call often: registers once (until it fails), at most one request at a time.
export function registerMeeting(id: string) {
  const meeting = getMeeting(id);
  if (!meeting || meeting.registerStatus === "done" || meeting.registerStatus === "failed" || registering.has(id)) return;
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
// MATCHED_WITH) and, if the meeting was already pushed to Big Brain, pushed again.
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
  if (meetingByGraphId(graphId)) throw new Error("This is your own meeting.");
  await joinBigBrain(me.id);
  await bigBrain("POST", `${path(graphId)}/join`, me.name ? { name: me.name } : {});
}

type Push = { data?: Record<string, unknown> } | null;

function joinedMeetingOf(push: Push) {
  const { event, meetingId } = push?.data ?? {};
  return event === "MEETING_PARTICIPANT_JOINED" && typeof meetingId === "string" ? meetingByGraphId(meetingId) : null;
}

// MEETING_PARTICIPANT_JOINED while the app is open refreshes that meeting's participants; tapping the
// notification opens the meeting. Returns the function that stops listening.
export function watchMeetingPushes(): () => void {
  const messaging = getMessaging();
  const refresh = (push: Push) => {
    const meeting = joinedMeetingOf(push);
    if (meeting) void refreshParticipants(meeting.id).catch(() => undefined);
  };
  const open = (push: Push) => {
    const meeting = joinedMeetingOf(push);
    if (!meeting) return;
    refresh(push);
    router.push({ pathname: "/meeting/[id]", params: { id: meeting.id } });
  };
  void getInitialNotification(messaging).then(open);
  const stops = [onMessage(messaging, refresh), onNotificationOpenedApp(messaging, open)];
  return () => stops.forEach((stop) => stop());
}
