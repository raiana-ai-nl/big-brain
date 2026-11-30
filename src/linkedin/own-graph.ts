import { query, type Statement } from "../../modules/relate-store";

// Links the saved Person to the signed-in account, so the app knows this phone already holds that person's graph.
export function ownerStatement(personId: string, ownerUid: string): Statement {
  return { cypher: "MATCH (p:Person {id: $id}) SET p.ownerUid = $ownerUid", parameters: { id: personId, ownerUid } };
}

export async function hasOwnGraph(ownerUid: string): Promise<boolean> {
  const rows = await query("MATCH (p:Person {ownerUid: $ownerUid}) RETURN p.id AS id LIMIT 1", { ownerUid });
  return rows.length > 0;
}
