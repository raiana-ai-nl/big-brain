import { bigBrain } from "@/lib/big-brain-api";

import { transaction, type Row } from "../../../modules/relate-store";

import { markGraphSynced } from "./pending-sync";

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

// Nodes and relationships received from a person met in person carry this: theirs to send, not this phone's.
const FROM_PERSON = "fromPerson";
const received = (properties: unknown) => ((properties ?? {}) as Properties)[FROM_PERSON] != null;

// The server takes no nulls and no empty lists (absent means the same), and keeps the id outside the properties.
function sendable(properties: unknown): Properties {
  const out: Properties = {};
  for (const [key, value] of Object.entries((properties ?? {}) as Properties)) {
    if (key === "id" || key === FROM_PERSON || value === null || value === undefined || (Array.isArray(value) && value.length === 0)) continue;
    out[key] = value;
  }
  return out;
}

// Meeting participants used to be linked with MATCHED_WITH, which Big Brain now reserves for a match both
// people accepted (and rejects in a push). Renames any such link to MET first; does nothing once done.
const RENAME_MATCHED_WITH = `MATCH (a:Person)-[r:MATCHED_WITH]->(b:Person)
  CREATE (a)-[:MET {since: r.since, via: r.via}]->(b)
  DELETE r`;

// A received node this phone's own data points at (the person met, a skill they brought): only what names it.
function nameOnly(properties: unknown): Properties {
  const { name, key } = (properties ?? {}) as Properties;
  return sendable({ name, key });
}

// This phone's own graph in its Relate store, in the shape Big Brain merges. AppDevice stays on the phone,
// and so does what another person's phone sent here, except the nodes this phone's own relationships end at.
export async function exportGraph(): Promise<SyncGraph> {
  const [, nodes, relationships] = await transaction([
    { cypher: RENAME_MATCHED_WITH },
    { cypher: `MATCH (n) WHERE NOT n:AppDevice RETURN ${NODE_ID("n")} AS id, labels(n) AS labels, properties(n) AS properties` },
    {
      cypher: `MATCH (a)-[r]->(b) WHERE NOT a:AppDevice AND NOT b:AppDevice
               RETURN type(r) AS type, ${NODE_ID("a")} AS source, ${NODE_ID("b")} AS target, properties(r) AS properties`,
    },
  ]);
  const own = relationships.filter((r: Row) => !received(r.properties));
  const linked = new Set(own.flatMap((r: Row) => [r.source, r.target]));
  return {
    nodes: nodes
      .filter((n: Row) => !received(n.properties) || linked.has(n.id))
      .map((n: Row) => ({
        id: n.id as string,
        labels: n.labels as string[],
        properties: received(n.properties) ? nameOnly(n.properties) : sendable(n.properties),
      })),
    relationships: own.map((r: Row) => ({
      type: r.type as string,
      from: r.source as string,
      to: r.target as string,
      properties: sendable(r.properties),
    })),
  };
}

// Pushes the phone's graph to Big Brain. Safe to repeat: what the server already has is counted as unchanged.
// A push carries the whole graph, so it also clears the "changes to sync" badge.
export async function syncGraph(deviceId: string): Promise<SyncResult> {
  const now = Date.now();
  const result = await bigBrain<SyncResult>("POST", "/sync/push", {
    deviceId,
    batchId: `profile-${now}`,
    sequence: now,
    timestamp: new Date(now).toISOString(),
    ...(await exportGraph()),
    source: { app: "big-brain-ios" },
  });
  markGraphSynced();
  return result;
}
