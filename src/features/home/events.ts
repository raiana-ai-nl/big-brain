// The events come from Big Brain (GET /events, see useEvents). This built-in list is only what the cards
// show until Big Brain answers, for a phone that is not on the event's network yet.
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
