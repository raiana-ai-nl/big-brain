import { joinBigBrain } from "@/features/big-brain/device";
import { syncGraph } from "@/features/big-brain/sync";
import { nameKey } from "@/linkedin/profile-graph";

import { query, transaction } from "../../../modules/relate-store";
import { getMeeting, updateMeeting, type Meeting } from "./meeting-store";

// A finished meeting in the graph, on the phone and in Big Brain:
//
//   (:Person)-[:ORGANISED]->(:Meeting {id: "<personId>:meeting:<id>", title, startedAt, endedAt, durationMs, languages})
//   (:Person)-[:ATTENDED]->(:Meeting)                              the organiser attends too; participants will join later
//   (:Meeting)-[:DISCUSSED {rank, frequency, depth}]->(:Interest {key, name})
//   (:Person)-[:INTERESTED_IN]->(:Interest)                        the same relationship the onboarding's topics use
//
// Interest is the existing shared node: keyed by its normalised name, so a topic from a meeting and the
// same topic typed in the onboarding (or found by someone else) are one node, here and in Big Brain.
// The transcript stays on the phone; only the meeting's metadata and topics go into the graph.

const MAX_ATTEMPTS = 3;
const running = new Set<string>();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const meetingNodeId = (personId: string, meetingId: string) => `${personId}:meeting:${meetingId}`;

async function personId(): Promise<string> {
  const [row] = await query("MATCH (p:Person) RETURN p.id AS id LIMIT 1");
  const id = row?.id;
  if (typeof id !== "string" || !id) throw new Error("No profile on this phone yet: create your graph first");
  return id;
}

// Writes the meeting into the phone's Relate store in one transaction. Safe to repeat: the meeting
// node merges on its id and its DISCUSSED links are replaced.
export async function saveMeetingToGraph(meeting: Meeting): Promise<{ personId: string; graphId: string }> {
  const person = await personId();
  const graphId = meetingNodeId(person, meeting.id);
  const durationMs = meeting.chunks.reduce((sum, c) => sum + c.durationMs, 0);
  const topics = (meeting.topics ?? [])
    .map((t) => ({ name: t.name, key: nameKey(t.name), rank: t.rank, frequency: t.frequency, depth: t.depth }))
    .filter((t) => t.key);

  await transaction([
    {
      cypher: `MATCH (p:Person {id: $personId})
               MERGE (m:Meeting {id: $id})
               SET m.title = $title, m.startedAt = $startedAt, m.endedAt = $endedAt,
                   m.durationMs = $durationMs, m.languages = $languages
               MERGE (p)-[:ORGANISED]->(m)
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
    { cypher: "MATCH (:Meeting {id: $id})-[d:DISCUSSED]->() DELETE d", parameters: { id: graphId } },
    {
      cypher: `MATCH (p:Person {id: $personId}), (m:Meeting {id: $id})
               UNWIND $topics AS t
               MERGE (i:Interest {key: t.key}) ON CREATE SET i.name = t.name
               MERGE (m)-[d:DISCUSSED]->(i) SET d.rank = t.rank, d.frequency = t.frequency, d.depth = t.depth
               MERGE (p)-[:INTERESTED_IN]->(i)`,
      parameters: { personId: person, id: graphId, topics },
    },
  ]);
  return { personId: person, graphId };
}

// Saves the meeting into the graph, then pushes the graph to Big Brain (registering this phone first,
// like "Join Big Brain"). Runs once the topics are known; at most one run per meeting at a time.
export function publishMeeting(id: string) {
  const meeting = getMeeting(id);
  if (!meeting || meeting.topicsStatus !== "done" || meeting.publishStatus === "done" || running.has(id)) return;
  running.add(id);
  void work(id).finally(() => running.delete(id));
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
