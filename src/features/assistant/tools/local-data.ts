import { query, type Parameters, type Row } from "../../../../modules/relate-store";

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
