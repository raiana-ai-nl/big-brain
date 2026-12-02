import { joinBigBrain } from "@/features/big-brain/device";
import { syncGraph } from "@/features/big-brain/sync";
import { ownPerson } from "@/linkedin/own-graph";
import { nameKey } from "@/linkedin/profile-graph";

import { transaction, type Statement } from "../../../modules/relate-store";
import { getMeeting, updateMeeting, type Meeting, type MeetingParticipant } from "./meeting-store";

// A finished meeting in the graph, on the phone and in Big Brain:
//
//   (:Person)-[:ORGANISED]->(:Meeting {id: "<personId>:meeting:<id>", title, startedAt, endedAt, durationMs, languages})
//   (:Person)-[:ATTENDED]->(:Meeting)                              the organiser attends too; participants will join later
//   (:Meeting)-[:DISCUSSED {rank, frequency, depth}]->(:Interest {key, name})
//   (:Person)-[:INTERESTED_IN]->(:Interest)                        the same relationship the onboarding's topics use
//   (participant:Person {id, name})-[:ATTENDED]->(:Meeting)        everyone who joined by QR code
//   (:Person)-[:MET {since, via}]->(participant:Person)            unless the two met already
//
// On a participant's phone, a meeting they joined gets the same shape from their side (saveMeetingToGraph).
//
// Interest is the existing shared node: keyed by its normalised name, so a topic from a meeting and the
// same topic typed in the onboarding (or found by someone else) are one node, here and in Big Brain.
// The transcript stays on the phone; only the meeting's metadata and topics go into the graph.

const MAX_ATTEMPTS = 3;
const running = new Set<string>();
const again = new Set<string>();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const meetingNodeId = (personId: string, meetingId: string) => `${personId}:meeting:${meetingId}`;

export async function personId(): Promise<string> {
  const me = await ownPerson();
  if (!me) throw new Error("No profile on this phone yet: create your graph first");
  return me.id;
}

// Each participant becomes a Person on this phone (the same id as their own Person, so Big Brain merges
// them), attends the meeting once its node exists, and has MET the organiser unless they met before.
// Not MATCHED_WITH: Big Brain reserves that for a match both people accepted, and rejects it from a phone.
export function participantStatements(personId: string, graphId: string, participants: MeetingParticipant[], now: string): Statement[] {
  return participants.flatMap((q) => [
    {
      cypher: `MATCH (me:Person {id: $me})
               MERGE (q:Person {id: $q.personId}) ON CREATE SET q.name = $q.name
               WITH me, q
               OPTIONAL MATCH (me)-[x:MET]-(q)
               WITH me, q, count(x) AS already
               WHERE already = 0
               CREATE (me)-[:MET {since: $now, via: $meeting}]->(q)`,
      parameters: { me: personId, q: { personId: q.personId, name: q.name }, now, meeting: graphId },
    },
    {
      cypher: "MATCH (q:Person {id: $id}), (m:Meeting {id: $meeting}) MERGE (q)-[:ATTENDED]->(m)",
      parameters: { id: q.personId, meeting: graphId },
    },
  ]);
}

// Writes the meeting into the phone's Relate store in one transaction. Safe to repeat: the meeting
// node merges on its id and its DISCUSSED links are replaced.
//
// A meeting this phone joined (meeting.organiser) is the organiser's meeting node, under its id from Big
// Brain: this person ATTENDED it, the organiser ORGANISED and ATTENDED it, the two MET (unless they had),
// and its topics become this person's interests, as they did for the organiser.
export async function saveMeetingToGraph(meeting: Meeting): Promise<{ personId: string; graphId: string }> {
  const person = await personId();
  const joined = meeting.organiser;
  if (joined && !meeting.graphId) throw new Error("This joined meeting has no id from Big Brain");
  const graphId = joined ? meeting.graphId! : meetingNodeId(person, meeting.id);
  const durationMs = meeting.chunks.length > 0 ? meeting.chunks.reduce((sum, c) => sum + c.durationMs, 0) : (meeting.durationMs ?? 0);
  const topics = (meeting.topics ?? [])
    .map((t) => ({ name: t.name, key: nameKey(t.name), rank: t.rank, frequency: t.frequency, depth: t.depth }))
    .filter((t) => t.key);
  const now = new Date().toISOString();

  await transaction([
    {
      cypher: `MATCH (p:Person {id: $personId})
               MERGE (m:Meeting {id: $id})
               SET m.title = $title, m.startedAt = $startedAt, m.endedAt = $endedAt,
                   m.durationMs = $durationMs, m.languages = $languages
               MERGE (p)-[:ATTENDED]->(m)`,
      parameters: {
        personId: person,
        id: graphId,
        title: meeting.title,
        startedAt: meeting.startedAt ?? null,
        endedAt: meeting.endedAt ?? null,
        durationMs,
        languages: meeting.languages ?? [],
      },
    },
    ...(joined
      ? []
      : [
          {
            cypher: `MATCH (p:Person {id: $personId}), (m:Meeting {id: $id}) MERGE (p)-[:ORGANISED]->(m)`,
            parameters: { personId: person, id: graphId },
          },
        ]),
    { cypher: "MATCH (:Meeting {id: $id})-[d:DISCUSSED]->() DELETE d", parameters: { id: graphId } },
    {
      cypher: `MATCH (p:Person {id: $personId}), (m:Meeting {id: $id})
               UNWIND $topics AS t
               MERGE (i:Interest {key: t.key}) ON CREATE SET i.name = t.name
               MERGE (m)-[d:DISCUSSED]->(i) SET d.rank = t.rank, d.frequency = t.frequency, d.depth = t.depth
               MERGE (p)-[:INTERESTED_IN]->(i)`,
      parameters: { personId: person, id: graphId, topics },
    },
    // The organiser of a joined meeting is met the same way the organiser met this person.
    ...participantStatements(person, graphId, joined ? [{ ...joined, joinedAt: now }] : (meeting.participants ?? []), now),
    // After participantStatements, which creates the organiser's Person on this phone.
    ...(joined
      ? [
          {
            cypher: `MATCH (o:Person {id: $id}), (m:Meeting {id: $meeting}) MERGE (o)-[:ORGANISED]->(m)`,
            parameters: { id: joined.personId, meeting: graphId },
          },
        ]
      : []),
  ]);
  return { personId: person, graphId };
}

// Saves the meeting into the graph, then pushes the graph to Big Brain (registering this phone first,
// like "Join Big Brain"). Runs once the topics are known; at most one run per meeting at a time.
export function publishMeeting(id: string) {
  const meeting = getMeeting(id);
  if (!meeting || meeting.topicsStatus !== "done" || meeting.publishStatus === "done" || running.has(id)) return;
  running.add(id);
  void work(id).finally(() => {
    running.delete(id);
    if (again.delete(id)) republishMeeting(id);
  });
}

// Someone joined after the meeting was (or while it is being) pushed: push it again with them in it,
// so Big Brain has them and tells them. Before the topics are in, the first push includes them anyway.
export function republishMeeting(id: string) {
  const meeting = getMeeting(id);
  if (!meeting || meeting.topicsStatus !== "done") return;
  if (running.has(id)) {
    again.add(id);
    return;
  }
  updateMeeting(id, (m) => ({ ...m, publishStatus: "pending", publishError: undefined }));
  publishMeeting(id);
}

async function work(id: string) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    updateMeeting(id, (m) => ({ ...m, publishStatus: "publishing", publishError: undefined }));
    try {
      const meeting = getMeeting(id);
      if (!meeting) return;
      const { personId: person, graphId } = await saveMeetingToGraph(meeting);
      updateMeeting(id, (m) => ({ ...m, graphId }));
      const device = await joinBigBrain(person);
      await syncGraph(device.id);
      updateMeeting(id, (m) => ({ ...m, publishStatus: "done", publishedAt: new Date().toISOString() }));
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const last = attempt === MAX_ATTEMPTS;
      updateMeeting(id, (m) => ({ ...m, publishStatus: last ? "failed" : "publishing", publishError: message }));
      if (!last) await wait(3_000 * attempt);
    }
  }
}

export function retryPublishMeeting(id: string) {
  updateMeeting(id, (m) => ({ ...m, publishStatus: "pending", publishError: undefined }));
  publishMeeting(id);
}
