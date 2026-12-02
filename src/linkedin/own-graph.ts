import { query, type Statement } from "../../modules/relate-store";

// Links the saved Person to the signed-in account, so the app knows this phone already holds that person's graph.
export function ownerStatement(personId: string, ownerUid: string): Statement {
  return { cypher: "MATCH (p:Person {id: $id}) SET p.ownerUid = $ownerUid", parameters: { id: personId, ownerUid } };
}

// The phone also holds other people now (meeting participants, linked by MET), so "the" Person
// is the one this phone's account owns: the one with ownerUid. A store saved before ownerUid existed
// falls back to the Person nobody here has MET and whose graph was not received from another phone.
// Ends in RETURN-able `p`; append a RETURN or more clauses.
export const OWN_PERSON = `MATCH (p:Person) WHERE p.ownerUid IS NOT NULL OR (p.fromPerson IS NULL AND NOT ()-[:MET]->(p))
  WITH p ORDER BY CASE WHEN p.ownerUid IS NULL THEN 1 ELSE 0 END, p.id LIMIT 1`;

// This phone's own Person: id and name, or null before the onboarding created it.
export async function ownPerson(): Promise<{ id: string; name: string | null } | null> {
  const [row] = await query(`${OWN_PERSON} RETURN p.id AS id, p.name AS name`);
  return typeof row?.id === "string" && row.id ? { id: row.id, name: typeof row.name === "string" ? row.name : null } : null;
}
