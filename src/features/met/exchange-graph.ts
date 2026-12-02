import type { SyncGraph } from "@/features/big-brain/sync";

import type { Statement } from "../../../modules/relate-store";

// What two phones send each other once they are linked: first each one's own graph, then "done"
// when the other's graph is saved. The graph has the shape the phone also pushes to Big Brain.
export type ExchangeMessage = { type: "graph"; personId: string; graph: SyncGraph } | { type: "done" };

type Properties = Record<string, unknown>;
type Ref = { label: string; by: "id" | "key"; value: string };

// Labels and relationship types become part of the Cypher text, so only plain names pass.
const NAME = /^[A-Za-z][A-Za-z0-9_]*$/;
const MAX_NODES = 5_000;
const MAX_RELATIONSHIPS = 20_000;
// Never taken from another phone: who owns a store, and whose data something is, is decided here.
const NOT_ACCEPTED = new Set(["ownerUid", "fromPerson"]);

const isValue = (v: unknown) => typeof v === "string" || typeof v === "number" || typeof v === "boolean";

function clean(properties: unknown): Properties {
  const out: Properties = {};
  for (const [key, value] of Object.entries((properties ?? {}) as Properties)) {
    if (NOT_ACCEPTED.has(key) || !NAME.test(key)) continue;
    if (isValue(value) || (Array.isArray(value) && value.length > 0 && value.every(isValue))) out[key] = value;
  }
  return out;
}

// This phone's graph as another phone may have it: without the link to the signed-in account.
export function forSending(graph: SyncGraph): SyncGraph {
  return { ...graph, nodes: graph.nodes.map((n) => ({ ...n, properties: clean(n.properties) })) };
}

export function parseMessage(text: string): ExchangeMessage | null {
  try {
    const message = JSON.parse(text) as Partial<ExchangeMessage> & Properties;
    if (message.type === "done") return { type: "done" };
    const graph = message.graph as SyncGraph | undefined;
    if (message.type !== "graph" || typeof message.personId !== "string" || !message.personId) return null;
    if (!Array.isArray(graph?.nodes) || !Array.isArray(graph?.relationships)) return null;
    return { type: "graph", personId: message.personId, graph };
  } catch {
    return null;
  }
}

function group<T>(groups: Map<string, T[]>, key: string, item: T) {
  const list = groups.get(key);
  if (list) list.push(item);
  else groups.set(key, [item]);
}

// Merges the graph of the person met (`from`) into this phone's store, for one transaction.
// Everything created here is marked `fromPerson`, so it is never pushed to Big Brain as this phone's own.
// Nodes this phone already had (a shared skill, its own person) are linked to, not changed.
// A second exchange with the same person replaces what the first one brought.
export function importStatements(from: string, mine: string, graph: SyncGraph): Statement[] {
  if (from === mine) throw new Error("The other phone sent your own profile");
  if (!graph.nodes.some((n) => n.id === from && n.labels?.includes("Person"))) throw new Error("The other phone sent no profile");

  const refs = new Map<string, Ref>();
  const nodeRows = new Map<string, { match: string; props: Properties }[]>();
  for (const node of graph.nodes.slice(0, MAX_NODES)) {
    const label = node.labels?.[0];
    if (typeof node.id !== "string" || !node.id || !label || !NAME.test(label) || label === "AppDevice") continue;
    const props = clean(node.properties);
    // Shared nodes (Skill, Company…) are found by their key here; a person's own nodes by their id.
    const ref: Ref =
      typeof props.key === "string" && node.id === `${label}:${props.key}`
        ? { label, by: "key", value: props.key }
        : { label, by: "id", value: node.id };
    refs.set(node.id, ref);
    if (node.id === mine) continue;
    group(nodeRows, `${ref.label}|${ref.by}`, { match: ref.value, props: ref.by === "id" ? { ...props, id: node.id } : props });
  }

  const relationshipRows = new Map<string, { from: string; to: string; props: Properties }[]>();
  for (const r of graph.relationships.slice(0, MAX_RELATIONSHIPS)) {
    const a = refs.get(r.from);
    const b = refs.get(r.to);
    if (!a || !b || typeof r.type !== "string" || !NAME.test(r.type)) continue;
    group(relationshipRows, `${r.type}|${a.label}|${a.by}|${b.label}|${b.by}`, { from: a.value, to: b.value, props: clean(r.properties) });
  }

  return [
    { cypher: "MATCH ()-[r]->() WHERE r.fromPerson = $from DELETE r", parameters: { from } },
    { cypher: "MERGE (p:Person {id: $from}) SET p.fromPerson = $from", parameters: { from } },
    ...[...nodeRows].map(([key, rows]) => {
      const [label, by] = key.split("|");
      return {
        cypher: `UNWIND $rows AS row
                 MERGE (n:${label} {${by}: row.match}) ON CREATE SET n.fromPerson = $from
                 WITH n, row WHERE n.fromPerson = $from
                 SET n += row.props`,
        parameters: { from, rows },
      };
    }),
    ...[...relationshipRows].map(([key, rows]) => {
      const [type, aLabel, aBy, bLabel, bBy] = key.split("|");
      return {
        cypher: `UNWIND $rows AS row
                 MATCH (a:${aLabel} {${aBy}: row.from}), (b:${bLabel} {${bBy}: row.to})
                 MERGE (a)-[r:${type}]->(b) ON CREATE SET r.fromPerson = $from
                 WITH r, row WHERE r.fromPerson = $from
                 SET r += row.props`,
        parameters: { from, rows },
      };
    }),
    // What an earlier exchange brought and this one no longer has.
    { cypher: "MATCH (n) WHERE n.fromPerson = $from AND NOT n:Person AND NOT (n)--() DELETE n", parameters: { from } },
  ];
}

// This phone's own record that its person met the other one: untagged, so the next sync tells Big Brain.
export function metStatement(mine: string, other: string, now: string): Statement {
  return {
    cypher: `MATCH (me:Person {id: $mine}), (q:Person {id: $other})
             MERGE (me)-[r:MET]->(q) ON CREATE SET r.since = $now, r.via = $via
             REMOVE r.fromPerson`,
    parameters: { mine, other, now, via: "code" },
  };
}
