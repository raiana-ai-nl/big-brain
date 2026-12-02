import { bigBrain } from "@/lib/big-brain-api";

import { transaction, type Row } from "../../../modules/relate-store";

type Properties = Record<string, unknown>;
export type SyncGraph = {
  nodes: { id: string; labels: string[]; properties: Properties }[];
  relationships: { type: string; from: string; to: string; properties: Properties }[];
};
export type SyncStats = {
  nodesCreated: number;
  nodesMerged: number;
  nodesUnchanged: number;
  relationshipsCreated: number;
  relationshipsMerged: number;
  relationshipsUnchanged: number;
  conflicts: number;
};
export type SyncResult = { graphVersion: number; changed: boolean; stats: SyncStats };

// A node's id on every phone: its own id (Person, Role, Study) or "Label:key" for shared nodes (Skill, Company…).
const NODE_ID = (n: string) => `coalesce(${n}.id, labels(${n})[0] + ':' + ${n}.key)`;

// The server takes no nulls and no empty lists (absent means the same), and keeps the id outside the properties.
function sendable(properties: unknown): Properties {
  const out: Properties = {};
  for (const [key, value] of Object.entries((properties ?? {}) as Properties)) {
    if (key === "id" || value === null || value === undefined || (Array.isArray(value) && value.length === 0)) continue;
    out[key] = value;
  }
  return out;
}

// Meeting participants used to be linked with MATCHED_WITH, which Big Brain now reserves for a match both
// people accepted (and rejects in a push). Renames any such link to MET first; does nothing once done.
const RENAME_MATCHED_WITH = `MATCH (a:Person)-[r:MATCHED_WITH]->(b:Person)
  CREATE (a)-[:MET {since: r.since, via: r.via}]->(b)
  DELETE r`;

// The profile graph in this phone's Relate store, in the shape Big Brain merges. AppDevice stays on the phone.
export async function exportGraph(): Promise<SyncGraph> {
  const [, nodes, relationships] = await transaction([
    { cypher: RENAME_MATCHED_WITH },
    { cypher: `MATCH (n) WHERE NOT n:AppDevice RETURN ${NODE_ID("n")} AS id, labels(n) AS labels, properties(n) AS properties` },
    {
      cypher: `MATCH (a)-[r]->(b) WHERE NOT a:AppDevice AND NOT b:AppDevice
               RETURN type(r) AS type, ${NODE_ID("a")} AS source, ${NODE_ID("b")} AS target, properties(r) AS properties`,
    },
  ]);
  return {
    nodes: nodes.map((n: Row) => ({ id: n.id as string, labels: n.labels as string[], properties: sendable(n.properties) })),
    relationships: relationships.map((r: Row) => ({
      type: r.type as string,
      from: r.source as string,
      to: r.target as string,
      properties: sendable(r.properties),
    })),
  };
}

// Pushes the phone's graph to Big Brain. Safe to repeat: what the server already has is counted as unchanged.
export async function syncGraph(deviceId: string): Promise<SyncResult> {
  const now = Date.now();
  return bigBrain<SyncResult>("POST", "/sync/push", {
    deviceId,
    batchId: `profile-${now}`,
    sequence: now,
    timestamp: new Date(now).toISOString(),
    ...(await exportGraph()),
    source: { app: "big-brain-ios" },
  });
}
