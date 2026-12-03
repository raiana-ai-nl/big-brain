import type { EventStatus } from "./event-status";

const word = (text: string, weight: number) => ({ text, weight });
const link = (source: string, target: string, meetings: number, people: number) => ({ source, target, meetings, people });

// A real snapshot of Raiana Summit's board (3 Dec), shown in development builds when Big Brain can't be reached,
// so the Events page can be seen and built against. Same shape as GET /status.json.
const SNAPSHOT: EventStatus = {
  generatedAt: new Date().toISOString(),
  counters: { people: 5, meetings: 14, topicsDiscussed: 32, matches: 4 },
  topics: [
    word("Knowledge graph", 3),
    word("Event matchmaking", 3),
    word("Product design", 3),
    word("Chat functionality", 3),
    word("QR code check-in", 3),
    word("Push notification", 3),
    word("Meeting confirmation", 3),
    word("audio transcription", 2),
    word("BigBrain", 2),
    word("data privacy", 2),
    word("cloud transcription", 2),
  ],
  skills: [
    word("Neo4j", 2),
    word("AI Software Development", 1),
    word("Knowledge Graphs", 1),
    word("Model Context Protocol (MCP)", 1),
    word("Retrieval-Augmented Generation (RAG)", 1),
    word("Technology Leadership", 1),
  ],
  graph: {
    nodes: [],
    links: [
      link("Knowledge graph", "Event matchmaking", 1, 2),
      link("Chat functionality", "Event matchmaking", 1, 2),
      link("Chat functionality", "Meeting confirmation", 1, 2),
      link("QR code check-in", "Event matchmaking", 1, 1),
      link("Push notification", "Chat functionality", 1, 1),
      link("Product design", "Knowledge graph", 0, 2),
      link("BigBrain", "Event matchmaking", 1, 1),
      link("data privacy", "cloud transcription", 1, 1),
      link("audio transcription", "cloud transcription", 1, 1),
    ],
  },
};

type Growth = { person?: boolean; topic?: string; skill?: string; meeting?: boolean };

// What the example board gains on each update, so the live network has something to show; an empty step changes nothing.
const GROWTH: Growth[] = [{ person: true }, {}, { topic: "GraphRAG", meeting: true }, { person: true }, {}, { skill: "Python" }, { topic: "Agents", meeting: true }, {}];

export function exampleStatus(step: number): EventStatus {
  const status: EventStatus = structuredClone(SNAPSHOT);
  GROWTH.slice(0, step).forEach((g) => {
    if (g.person) status.counters.people += 1;
    if (g.meeting) status.counters.meetings += 1;
    if (g.topic) {
      status.topics.push(word(g.topic, 1));
      status.counters.topicsDiscussed += 1;
      status.graph.links.push(link(g.topic, "Knowledge graph", 1, 1));
    }
    if (g.skill) status.skills.push(word(g.skill, 1));
  });
  status.generatedAt = new Date().toISOString();
  return status;
}
