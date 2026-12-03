import { palette } from "@/features/onboarding/theme";

import type { EventStatus } from "./event-status";

export type NetNode = { key: string; x: number; y: number; r: number; color: string; amp: number; speed: number; phase: number; born: number };
export type NetLink = { a: number; b: number; color: string; width: number; alpha: number; born: number };
export type Network = { nodes: NetNode[]; links: NetLink[] };
export type Area = { width: number; height: number; top: number };

const MAX_TOPICS = 24;
const MAX_RADIUS = 7;
const MIN_GAP = 16;
const TRIES = 14;
const SIDE_MARGIN = 14;
const BOTTOM_MARGIN = 12;
const LINK_ALPHA = 0.4;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

// A spot that depends only on the topic (so it keeps it from one update to the next), nudged away from topics already placed.
function placeOf(key: string, area: Area, taken: NetNode[]) {
  const c = { x: area.width / 2, y: area.top + (area.height - area.top) / 2 };
  const rx = area.width / 2 - SIDE_MARGIN;
  const ry = (area.height - area.top) / 2 - BOTTOM_MARGIN;
  let best = c;
  for (let i = 0; i < TRIES; i++) {
    const h = hash(`${key}#${i}`);
    const angle = ((h % 3600) / 3600) * Math.PI * 2;
    const reach = Math.sqrt(((h >>> 12) % 1000) / 1000);
    const spot = { x: c.x + Math.cos(angle) * reach * rx, y: c.y + Math.sin(angle) * reach * ry };
    best = spot;
    if (taken.every((n) => Math.hypot(n.x - spot.x, n.y - spot.y) > MIN_GAP)) break;
  }
  return best;
}

function motion(key: string) {
  const h = hash(`${key}~`);
  return { amp: 1.2 + (h % 100) / 45, speed: 0.35 + ((h >>> 8) % 100) / 220, phase: ((h >>> 16) % 628) / 100 };
}

// The event's topics as dots, sized by how many people care about them, joined where they were discussed together
// or are shared by the same people. No labels and no people: just the shape of what the room talks about.
// `seen` holds the keys from the last update: anything not in it is new and gets `now` as its birth, to pop in.
export function buildNetwork(status: EventStatus, area: Area, seen: Set<string>, now: number): Network {
  const nodes: NetNode[] = [];
  const index = new Map<string, number>();
  status.topics.slice(0, MAX_TOPICS).forEach((t) => {
    const key = `topic:${t.text}`;
    index.set(key, nodes.length);
    const place = placeOf(key, area, nodes);
    nodes.push({ key, ...place, r: Math.min(MAX_RADIUS, 2.8 + t.weight * 1.2), color: palette.interest, ...motion(key), born: seen.size === 0 || seen.has(key) ? -1 : now });
  });

  const links: NetLink[] = [];
  status.graph.links.forEach((l) => {
    const a = index.get(`topic:${l.source}`);
    const b = index.get(`topic:${l.target}`);
    if (a === undefined || b === undefined) return;
    const discussed = l.meetings > 0;
    links.push({ a, b, color: discussed ? palette.interest : palette.skill, width: discussed ? 1 + l.meetings * 0.5 : 1, alpha: LINK_ALPHA, born: Math.max(nodes[a].born, nodes[b].born) });
  });
  return { nodes, links };
}

export const networkKeys = (network: Network) => new Set(network.nodes.map((n) => n.key));
