import type { SyncGraph } from "@/features/braive/sync";

import type { Statement } from "../../../modules/relate-store";

// An interest of the people the sender met before: how many of them have it, never who.
export type ConnectionInterest = { key: string; name: string; people: number };

// What two phones send each other once they are linked: "hello" with who they are, then each one's own
// graph with their connections' interests, then "done" when the other's graph is saved.
export type ExchangeMessage =
  | { type: "hello"; personId: string }
  | { type: "graph"; personId: string; graph: SyncGraph; connectionInterests: ConnectionInterest[] }
  | { type: "done" };

// The link from this phone's person to an interest a swap brought and they did not have yet.
// `source` says where it came from: the person met, or one of the people that person met (not named).
export const DISCOVERED = "DISCOVERED";
export type DiscoverySource = "met" | "third_party";

type Properties = Record<string, unknown>;
type Ref = { label: string; by: "id" | "key"; value: string };

// Labels and relationship types become part of the Cypher text, so only plain names pass.
const NAME = /^[A-Za-z][A-Za-z0-9_]*$/;
const MAX_NODES = 5_000;
const MAX_RELATIONSHIPS = 20_000;
const MAX_CONNECTION_INTERESTS = 1_000;
const MAX_NAME_LENGTH = 200;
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

const isOtherPerson = (node: SyncGraph["nodes"][number], mine: string) => node.labels?.includes("Person") && node.id !== mine;

// This phone's graph as another phone may have it: without the link to the signed-in account,
// and without the other people in it (those met before) or anything that points at them.
export function forSending(graph: SyncGraph, mine: string): SyncGraph {
  const left = new Set(graph.nodes.filter((n) => isOtherPerson(n, mine)).map((n) => n.id));
  return {
    nodes: graph.nodes.filter((n) => !left.has(n.id)).map((n) => ({ ...n, properties: clean(n.properties) })),
    relationships: graph.relationships.filter((r) => !left.has(r.from) && !left.has(r.to)),
  };
}

const short = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= MAX_NAME_LENGTH;

function connectionInterests(list: unknown): ConnectionInterest[] {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, MAX_CONNECTION_INTERESTS)
    .filter((i): i is ConnectionInterest => short(i?.key) && short(i?.name) && Number.isInteger(i?.people) && i.people > 0)
    .map(({ key, name, people }) => ({ key, name, people }));
}

export function parseMessage(text: string): ExchangeMessage | null {
  try {
    const message = JSON.parse(text) as Partial<ExchangeMessage> & Properties;
    if (message.type === "done") return { type: "done" };
    if (typeof message.personId !== "string" || !message.personId) return null;
    if (message.type === "hello") return { type: "hello", personId: message.personId };
    const graph = message.graph as SyncGraph | undefined;
    if (message.type !== "graph" || !Array.isArray(graph?.nodes) || !Array.isArray(graph?.relationships)) return null;
    return { type: "graph", personId: message.personId, graph, connectionInterests: connectionInterests(message.connectionInterests) };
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
// Other people in what was sent are left out, with everything that points at them; of the people
// `from` met, only `theirConnections` comes along. Interests this phone's person does not have yet,
// from `from` or from those people, are linked to them as DISCOVERED.
export function importStatements(from: string, mine: string, graph: SyncGraph, theirConnections: ConnectionInterest[] = []): Statement[] {
  if (from === mine) throw new Error("The other phone sent your own profile");
  if (!graph.nodes.some((n) => n.id === from && n.labels?.includes("Person"))) throw new Error("The other phone sent no profile");

  const refs = new Map<string, Ref>();
  const nodeRows = new Map<string, { match: string; props: Properties }[]>();
  for (const node of graph.nodes.slice(0, MAX_NODES)) {
    const label = node.labels?.[0];
    if (typeof node.id !== "string" || !node.id || !label || !NAME.test(label) || label === "AppDevice") continue;
    if (isOtherPerson(node, from)) continue;
    const props = clean(node.properties);
    // Shared nodes (Skill, Company…) are found by their key here; a person's own nodes by their id.
    const ref: Ref =
      typeof props.key === "string" && node.id === `${label}:${props.key}`
        ? { label, by: "key", value: props.key }
        : { label, by: "id", value: node.id };
    refs.set(node.id, ref);
    group(nodeRows, `${ref.label}|${ref.by}`, { match: ref.value, props: ref.by === "id" ? { ...props, id: node.id } : props });
  }

  const relationshipRows = new Map<string, { from: string; to: string; props: Properties }[]>();
  for (const r of graph.relationships.slice(0, MAX_RELATIONSHIPS)) {
    const a = refs.get(r.from);
    const b = refs.get(r.to);
    if (!a || !b || typeof r.type !== "string" || !NAME.test(r.type)) continue;
    group(relationshipRows, `${r.type}|${a.label}|${a.by}|${b.label}|${b.by}`, { from: a.value, to: b.value, props: clean(r.properties) });
  }

  // The person met comes first: an interest they have themselves is not also listed as a third party's.
  const discovered = new Map<string, { key: string; name: string; source: DiscoverySource; people: number }>();
  for (const r of graph.relationships) {
    const interest = refs.get(r.to);
    if (r.type !== "INTERESTED_IN" || r.from !== from || interest?.label !== "Interest" || interest.by !== "key") continue;
    discovered.set(interest.value, { key: interest.value, name: interest.value, source: "met", people: 1 });
  }
  for (const i of theirConnections) if (!discovered.has(i.key)) discovered.set(i.key, { ...i, source: "third_party" });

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
    ...(discovered.size > 0
      ? [
          {
            cypher: `UNWIND $rows AS row
                     MATCH (me:Person {id: $mine})
                     MERGE (i:Interest {key: row.key}) ON CREATE SET i.fromPerson = $from, i.name = row.name
                     WITH me, i, row WHERE NOT (me)-[:INTERESTED_IN]->(i)
                     MERGE (me)-[r:${DISCOVERED} {fromPerson: $from}]->(i)
                     SET r.source = row.source, r.people = row.people`,
            parameters: { from, mine, rows: [...discovered.values()] },
          },
        ]
      : []),
    // What an earlier exchange brought and this one no longer has, other people it brought included.
    { cypher: "MATCH (n) WHERE n.fromPerson = $from AND (n.id IS NULL OR n.id <> $from) AND NOT (n)--() DELETE n", parameters: { from } },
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
