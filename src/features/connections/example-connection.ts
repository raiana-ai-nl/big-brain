import { ownPerson } from "@/linkedin/own-graph";
import { nameKey } from "@/linkedin/profile-graph";

import { transaction, type Statement } from "../../../modules/relate-store";

// Development only: a made-up person saved as if their phone had sent their graph, so Connections can be tried in the
// simulator. Everything is marked `fromPerson`, the met link too, so a sync never sends any of it to Braive.
const EXAMPLE = {
  id: "example-lucas-meyer",
  name: "Lucas Meyer",
  headline: "ML engineer · knowledge graphs at Neo4j",
  location: "Utrecht",
  summary: "Builds graph-backed AI agents for supply chains. Previously at Volvo, where he moved logistics data into Neo4j. Happiest when a messy dataset turns into a clean graph.",
  email: "lucas.meyer@example.com",
  linkedinUrl: "linkedin.com/in/example-lucas-meyer",
  interests: ["Knowledge graphs", "AI agents", "GraphRAG"],
  skills: ["Neo4j", "Python", "Cypher"],
  goals: ["Hiring"],
};

const LISTS = [
  { label: "Interest", rel: "INTERESTED_IN", names: EXAMPLE.interests },
  { label: "Skill", rel: "HAS_SKILL", names: EXAMPLE.skills },
  { label: "Target", rel: "HAS_TARGET", names: EXAMPLE.goals },
];

export async function addExampleConnection(): Promise<void> {
  const me = await ownPerson();
  if (!me) return;
  const { id, interests: _i, skills: _s, goals: _g, ...props } = EXAMPLE;
  const statements: Statement[] = [
    { cypher: "MERGE (q:Person {id: $id}) SET q += $props, q.fromPerson = $id", parameters: { id, props } },
    {
      cypher: `MATCH (me:Person {id: $me}), (q:Person {id: $id})
               MERGE (me)-[r:MET]->(q) SET r.since = $now, r.via = "example", r.fromPerson = $id`,
      parameters: { me: me.id, id, now: new Date().toISOString() },
    },
    ...LISTS.map(({ label, rel, names }) => ({
      cypher: `MATCH (q:Person {id: $id})
               UNWIND $items AS item
               MERGE (n:${label} {key: item.key}) ON CREATE SET n.name = item.name, n.fromPerson = $id
               MERGE (q)-[x:${rel}]->(n) SET x.fromPerson = $id`,
      parameters: { id, items: names.map((name) => ({ name, key: nameKey(name) })) },
    })),
  ];
  await transaction(statements);
}
