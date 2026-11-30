import type { Statement } from "../../modules/relate-store";

// Links the saved Person to the signed-in account, so the app knows this phone already holds that person's graph.
export function ownerStatement(personId: string, ownerUid: string): Statement {
  return { cypher: "MATCH (p:Person {id: $id}) SET p.ownerUid = $ownerUid", parameters: { id: personId, ownerUid } };
}
