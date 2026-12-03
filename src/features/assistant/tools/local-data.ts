import { auth } from "@/lib/firebase";

import { query, type Parameters, type Row } from "../../../../modules/relate-store";

const NO_ACCOUNT = "";
const WRITE_CLAUSES = /\b(CREATE|MERGE|SET|DELETE|DETACH|REMOVE|DROP|FOREACH|CALL|LOAD\s+CSV)\b/i;

export class NotReadOnlyError extends Error {
  constructor() {
    super("Assistant tools can only read the graph.");
  }
}

// The only way assistant tools reach data: a read-only query on the Relate graph stored on this phone.
// Anything that could change the graph is refused before it runs.
export async function readLocalGraph(cypher: string, parameters: Parameters = {}): Promise<Row[]> {
  if (WRITE_CLAUSES.test(cypher)) throw new NotReadOnlyError();
  return query(cypher, parameters);
}

// The same, scoped to the signed-in account's own Person (OWN_PERSON reads $ownerUid). Another account gets nothing.
export function readOwnLocalGraph(cypher: string): Promise<Row[]> {
  return readLocalGraph(cypher, { ownerUid: auth.currentUser?.uid ?? NO_ACCOUNT });
}
