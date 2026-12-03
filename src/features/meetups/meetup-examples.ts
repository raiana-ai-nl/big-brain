import type { Meetup } from "@/features/home/useMeetups";

const MINUTE = 60_000;
const TIMEZONE = "Europe/Amsterdam";
const VENUE = "Kromhouthal, Amsterdam";

const STARTED = Date.now();
const inMinutes = (minutes: number) => new Date(STARTED + minutes * MINUTE).toISOString();

export const isExampleMeetup = (meetup: Meetup) => meetup.id.startsWith("example-");

// Tables shown in development builds while the server has none for you, so the Meetings tab can be seen and built against.
// Their times count from when the app started, so every screen shows the same ones.
// They use the full shape the app expects, including `going` and `topics`, which GET /meetups does not send yet.
export function exampleMeetups(): Meetup[] {
  return [
    {
      id: "example-neo4j",
      skill: "Neo4j",
      room: "Room A",
      venue: VENUE,
      startsAt: inMinutes(25),
      endsAt: inMinutes(55),
      timezone: TIMEZONE,
      people: 6,
      going: 4,
      topics: ["GraphRAG", "Agents", "Cypher"],
    },
    {
      id: "example-product",
      skill: "Product design",
      room: "Room B",
      venue: VENUE,
      startsAt: inMinutes(185),
      endsAt: inMinutes(215),
      timezone: TIMEZONE,
      people: 8,
      going: 5,
      topics: ["Onboarding", "User research"],
    },
  ];
}
