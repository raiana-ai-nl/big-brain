import { auth } from "@/lib/firebase";

import { transaction, type Row, type Statement } from "../../modules/relate-store";

const NO_ACCOUNT = "";

// Links the saved Person to the signed-in account, so the app knows this phone already holds that person's graph.
export function ownerStatement(personId: string, ownerUid: string): Statement {
  return { cypher: "MATCH (p:Person {id: $id}) SET p.ownerUid = $ownerUid", parameters: { id: personId, ownerUid } };
}

// The phone also holds other people (meeting participants, linked by MET), so "the" Person is the one
// the signed-in account owns. Another account on this phone sees no graph and builds its own.
// Ends in RETURN-able `p`; append a RETURN or more clauses, and read it with `readOwnGraph`.
export const OWN_PERSON = "MATCH (p:Person) WHERE p.ownerUid = $ownerUid WITH p LIMIT 1";

const CLAIM_LEGACY_GRAPH = `OPTIONAL MATCH (o:Person) WHERE o.ownerUid IS NOT NULL
  WITH count(o) AS owned WHERE owned = 0
  MATCH (p:Person) WHERE p.ownerUid IS NULL AND p.fromPerson IS NULL AND NOT ()-[:MET]->(p)
  WITH p ORDER BY p.id LIMIT 1 SET p.ownerUid = $ownerUid`;

const signedInUid = (): string => auth.currentUser?.uid ?? NO_ACCOUNT;

function owned(cypher: string): Statement {
  return { cypher, parameters: { ownerUid: signedInUid() } };
}

export async function readOwnGraph(reads: { cypher: string }[]): Promise<Row[][]> {
  const uid = signedInUid();
  const claim: Statement[] = uid ? [owned(CLAIM_LEGACY_GRAPH)] : [];
  const results = await transaction([...claim, ...reads.map(({ cypher }) => owned(cypher))]);
  return results.slice(claim.length);
}

// This phone's own Person: id and name, or null before the onboarding created it.
export async function ownPerson(): Promise<{ id: string; name: string | null } | null> {
  const [rows] = await readOwnGraph([{ cypher: `${OWN_PERSON} RETURN p.id AS id, p.name AS name` }]);
  const row = rows?.[0];
  return typeof row?.id === "string" && row.id ? { id: row.id, name: typeof row.name === "string" ? row.name : null } : null;
}
