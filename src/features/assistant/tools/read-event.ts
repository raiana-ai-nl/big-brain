import { OWN_PERSON } from "@/linkedin/own-graph";

import { schema } from "../model/on-device-model";
import { untrustedText } from "../policy/untrusted-text";

import { defineLocalTool } from "./define-tool";
import { listLocalMeetings, readLocalTranscript, readOwnLocalGraph } from "./local-data";

export type EventPerson = { name: string; headline: string | null };
export type EventMeeting = { title: string; people: number; topics: string[] };
// `mine`: the person's own skills and interests, for hashtags about their field.
// `organisations`: the person's own companies and schools: names the model must never take for a person.
export type EventFacts = { people: EventPerson[]; meetings: EventMeeting[]; mine: string[]; organisations: string[] };

const MAX_PEOPLE = 8;
const MAX_MEETINGS = 5;
const MAX_TOPICS = 5;
// Enough of a talk for the model to pick up what was learned, within its small context.
const EXCERPT_CHARS = 1_200;

const MET = `${OWN_PERSON} MATCH (p)-[:MET]-(o:Person) WHERE o.name IS NOT NULL RETURN DISTINCT o.name AS name, o.headline AS headline ORDER BY name`;

const MINE = `${OWN_PERSON} MATCH (p)-[:HAS_SKILL|INTERESTED_IN]->(n) WHERE n:Skill OR n:Interest RETURN DISTINCT n.name AS name ORDER BY name`;
const MAX_MINE = 20;
const ORGANISATIONS = `${OWN_PERSON} MATCH (p)-[:WORKED_AT|STUDIED_AT]->(n) WHERE n:Company OR n:School RETURN DISTINCT n.name AS name ORDER BY name`;

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);

// The meetings that have something to tell: ones whose topics are known, or that have a transcript to read. Newest first.
const meetings = () => listLocalMeetings().filter((meeting) => (meeting.topics?.length ?? 0) > 0 || (readLocalTranscript(meeting.id)?.trim() ?? "") !== "");

// What happened at the event, as far as this phone knows: the people met and the meetings with their topics.
// Read by the profile screen to brief the model; the transcripts stay behind the tool below.
export async function readEventFacts(): Promise<EventFacts> {
  const rows = await readOwnLocalGraph(MET);
  const people = rows.flatMap((row) => {
    const name = text(row.name);
    return name ? [{ name, headline: text(row.headline) }] : [];
  });
  const mine = (await readOwnLocalGraph(MINE)).flatMap((row) => text(row.name) ?? []);
  const organisations = (await readOwnLocalGraph(ORGANISATIONS)).flatMap((row) => text(row.name) ?? []);
  return {
    organisations,
    mine: mine.slice(0, MAX_MINE),
    people: people.slice(0, MAX_PEOPLE),
    meetings: meetings()
      .slice(0, MAX_MEETINGS)
      .map((meeting) => ({
        title: meeting.title,
        people: (meeting.participants?.length ?? 0) + 1,
        topics: [...(meeting.topics ?? [])].sort((a, b) => a.rank - b.rank).slice(0, MAX_TOPICS).map((topic) => topic.name),
      })),
  };
}

// Lets the model read what was said in one meeting. Other people spoke there, so the text comes back as marked data.
export const readMeetingNotes = defineLocalTool({
  name: "readMeetingNotes",
  description: "Reads the start of the transcript of one meeting the user recorded at the event, to see what was discussed and learned.",
  input: schema.object({
    meeting: schema.number({ description: "Which meeting, by its number in the list (1 is the first)." }),
  }),
  run: async ({ meeting }) => {
    const picked = meetings()[Math.round(meeting) - 1];
    if (!picked) return { error: "There is no meeting with that number." };
    const transcript = readLocalTranscript(picked.id);
    // A joined meeting was recorded on someone else's phone: only its topics are here.
    if (!transcript) return { title: picked.title, notes: "No transcript on this phone for this meeting. Use its topics." };
    return { title: picked.title, notes: untrustedText("transcript", transcript, EXCERPT_CHARS) };
  },
});
