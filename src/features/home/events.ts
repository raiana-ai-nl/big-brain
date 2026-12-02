// The events this app knows about. The Big Brain server has no events API yet, so they live here.
export type EventCover = "stage" | "hall";

export type BigBrainEvent = {
  id: string;
  name: string;
  city: string;
  venue: string;
  startsAt: string;
  people: number;
  cover: EventCover;
  live: boolean;
};

export const EVENTS: BigBrainEvent[] = [
  { id: "raiana-summit", name: "Raiana Summit", city: "Amsterdam", venue: "Kromhouthal", startsAt: "2026-12-04T09:00:00+01:00", people: 128, cover: "stage", live: true },
  { id: "neo4j-connect", name: "Neo4j Connect", city: "Utrecht", venue: "Jaarbeurs", startsAt: "2026-12-16T10:00:00+01:00", people: 64, cover: "hall", live: false },
];

export const CURRENT_EVENT = EVENTS[0];
