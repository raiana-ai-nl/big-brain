import { useEffect, useState } from "react";

import { ownPerson } from "@/linkedin/own-graph";
import { nameKey } from "@/linkedin/profile-graph";

import { query, type Row } from "../../../../modules/relate-store";

// What one person's graph on this phone says about them, for the connected moment and their Connections page.
export type GraphFacts = { interests: string[]; skills: string[]; companies: string[]; schools: string[]; goals: string[] };

export type SharedThing = { name: string; kind: "skill" | "interest" };

export type ConnectionSummary = { mine: GraphFacts; theirs: GraphFacts; shared: SharedThing[] };

const FACTS = {
  interests: "MATCH (:Person {id: $id})-[:INTERESTED_IN]->(n:Interest) RETURN n.name AS name ORDER BY name",
  skills: "MATCH (:Person {id: $id})-[:HAS_SKILL]->(n:Skill) RETURN n.name AS name ORDER BY name",
  companies: "MATCH (:Person {id: $id})-[:WORKED_AT]->(n:Company) RETURN n.name AS name ORDER BY name",
  schools: "MATCH (:Person {id: $id})-[:STUDIED_AT]->(n:School) RETURN n.name AS name ORDER BY name",
  goals: "MATCH (:Person {id: $id})-[:HAS_TARGET]->(n:Target) RETURN n.name AS name ORDER BY name",
} as const;

const names = (rows: Row[]) => rows.map((row) => row.name).filter((name): name is string => typeof name === "string" && name !== "");

export async function loadGraphFacts(personId: string): Promise<GraphFacts> {
  const [interests, skills, companies, schools, goals] = await Promise.all(Object.values(FACTS).map((cypher) => query(cypher, { id: personId }).then(names)));
  return { interests, skills, companies, schools, goals };
}

function sharedOf(mine: GraphFacts, theirs: GraphFacts): SharedThing[] {
  const pick = (a: string[], b: string[], kind: SharedThing["kind"]) => {
    const theirKeys = new Set(b.map(nameKey));
    return a.filter((name) => theirKeys.has(nameKey(name))).map((name) => ({ name, kind }));
  };
  return [...pick(mine.skills, theirs.skills, "skill"), ...pick(mine.interests, theirs.interests, "interest")];
}

// Your graph and the graph of the person you just met, both read from this phone, and what they have in common.
export async function loadConnectionSummary(theirId: string): Promise<ConnectionSummary | null> {
  const me = await ownPerson();
  if (!me) return null;
  const [mine, theirs] = await Promise.all([loadGraphFacts(me.id), loadGraphFacts(theirId)]);
  return { mine, theirs, shared: sharedOf(mine, theirs) };
}

// The summary once the other person's graph is on this phone (null until then, or when it can't be read).
export function useConnectionSummary(theirId: string | null): ConnectionSummary | null {
  const [loaded, setLoaded] = useState<{ id: string; summary: ConnectionSummary | null } | null>(null);

  useEffect(() => {
    if (!theirId) return;
    let active = true;
    loadConnectionSummary(theirId)
      .catch(() => null)
      .then((summary) => active && setLoaded({ id: theirId, summary }));
    return () => {
      active = false;
    };
  }, [theirId]);

  return loaded && loaded.id === theirId ? loaded.summary : null;
}

// For the development preview: someone made up, compared with your real graph.
export function exampleSummary(mine: GraphFacts): ConnectionSummary {
  const theirs: GraphFacts = {
    interests: ["AI agents", ...mine.interests.slice(0, 1)],
    skills: ["Python", ...mine.skills.slice(0, 1)],
    companies: ["Neo4j", "Volvo"],
    schools: ["TU Delft"],
    goals: ["Hiring"],
  };
  return { mine, theirs, shared: sharedOf(mine, theirs) };
}
