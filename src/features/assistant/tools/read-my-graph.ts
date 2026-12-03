import { OWN_PERSON } from "@/linkedin/own-graph";

import type { Row } from "../../../../modules/relate-store";
import { schema } from "../model/on-device-model";

import { defineLocalTool } from "./define-tool";
import { readOwnLocalGraph } from "./local-data";

const ABOUT = ["skills", "interests", "goals", "work", "education", "languages"] as const;
type About = (typeof ABOUT)[number];

const QUERIES: Record<About, string> = {
  skills: `${OWN_PERSON} MATCH (p)-[:HAS_SKILL]->(n:Skill) RETURN n.name AS name ORDER BY name`,
  interests: `${OWN_PERSON} MATCH (p)-[:INTERESTED_IN]->(n:Interest) RETURN n.name AS name ORDER BY name`,
  goals: `${OWN_PERSON} MATCH (p)-[:HAS_TARGET]->(n:Target) RETURN n.name AS name ORDER BY name`,
  work: `${OWN_PERSON} MATCH (p)-[:WORKED_AT]->(c:Company)
         OPTIONAL MATCH (p)-[:HELD]->(r:Role)-[:AT]->(c)
         WITH c, r ORDER BY r.order
         WITH c, collect(r.title)[0] AS title
         RETURN CASE WHEN title IS NULL THEN c.name ELSE title + ' at ' + c.name END AS name`,
  education: `${OWN_PERSON} MATCH (p)-[:STUDIED_AT]->(s:School) RETURN s.name AS name ORDER BY name`,
  languages: `${OWN_PERSON} MATCH (p)-[:SPEAKS]->(n:Language) RETURN n.name AS name ORDER BY name`,
};

const names = (rows: Row[]) => rows.map((row) => row.name).filter((name): name is string => typeof name === "string" && name !== "");

// Lets the model read the user's own profile from the graph on this phone.
export const readMyGraph = defineLocalTool({
  name: "readMyGraph",
  description: "Reads the user's own profile from their graph on this phone: their skills, interests, goals at the event, work, education or languages.",
  input: schema.object({
    about: schema.enum(ABOUT, { description: "Which part of the user's profile to read." }),
  }),
  run: async ({ about }) => ({ about, items: names(await readOwnLocalGraph(QUERIES[about])) }),
});
