import { palette } from "@/features/onboarding/theme";

import type { EventStatus } from "./event-status";

export type NetNode = { key: string; label: string; x: number; y: number; r: number; color: string; amp: number; speed: number; phase: number; born: number };
export type NetLink = { a: number; b: number; color: string; width: number; alpha: number; born: number };
export type Network = { nodes: NetNode[]; links: NetLink[] };
export type Area = { width: number; height: number; top: number };

const MAX_TOPICS = 16;
const MAX_SKILLS = 8;
const MAX_PEOPLE = 12;
const MAX_RADIUS = 6.5;
const MIN_GAP = 15;
const TRIES = 14;
const SIDE_MARGIN = 14;
const BOTTOM_MARGIN = 12;
const PERSON_COLOR = "#9aa3b3";
const SPOKE_COLOR = "#c3cad6";
const YOU_LINK_COLOR = "#9fb4ea";

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function centreOf(area: Area) {
  return { x: area.width / 2, y: area.top + (area.height - area.top) / 2 };
}

// A spot that depends only on the key (so a node keeps it from one update to the next), nudged away from nodes already placed.
function placeOf(key: string, area: Area, taken: NetNode[]) {
  const c = centreOf(area);
  const rx = area.width / 2 - SIDE_MARGIN;
  const ry = (area.height - area.top) / 2 - BOTTOM_MARGIN;
  let best = c;
  for (let i = 0; i < TRIES; i++) {
    const h = hash(`${key}#${i}`);
    const angle = ((h % 3600) / 3600) * Math.PI * 2;
    const reach = 0.28 + 0.72 * Math.sqrt(((h >>> 12) % 1000) / 1000);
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

// The event's Big Brain as a drawing: the busiest topics (purple) and skills (green) sized by weight, the real links between
// topics, the people around them (grey; who has what is never sent, so their links are only a picture), and you in the middle.
// `seen` holds the keys from the last update: anything not in it is new and gets `now` as its birth, to pop in.
export function buildNetwork(status: EventStatus, area: Area, seen: Set<string>, now: number, myInterests: string[]): Network {
  const nodes: NetNode[] = [];
  const index = new Map<string, number>();
  const add = (key: string, label: string, r: number, color: string, fixed?: { x: number; y: number }) => {
    const place = fixed ?? placeOf(key, area, nodes);
    index.set(key, nodes.length);
    nodes.push({ key, label, ...place, r, color, ...motion(key), born: seen.size === 0 || seen.has(key) ? -1 : now });
  };
  const size = (weight: number) => Math.min(MAX_RADIUS, 2.6 + weight * 1.1);

  add("you", "you", 7, palette.person, centreOf(area));
  status.topics.slice(0, MAX_TOPICS).forEach((t) => add(`topic:${t.text}`, t.text, size(t.weight), palette.interest));
  status.skills.slice(0, MAX_SKILLS).forEach((s) => add(`skill:${s.text}`, s.text, size(s.weight), palette.skill));
  const interests = [...index.keys()].filter((k) => k !== "you");
  const people = Math.min(MAX_PEOPLE, Math.max(0, status.counters.people - 1));
  for (let i = 1; i <= people; i++) add(`person:${i}`, "someone joined", 3.2, PERSON_COLOR);

  const links: NetLink[] = [];
  const join = (a: string, b: string, color: string, width: number, alpha: number) => {
    const ia = index.get(a);
    const ib = index.get(b);
    if (ia === undefined || ib === undefined) return;
    links.push({ a: ia, b: ib, color, width, alpha, born: Math.max(nodes[ia].born, nodes[ib].born) });
  };
  status.graph.links.forEach((l) => join(`topic:${l.source}`, `topic:${l.target}`, palette.interest, l.meetings > 0 ? 1.2 : 0.9, 0.32));
  for (let i = 1; i <= people && interests.length > 0; i++) {
    const h = hash(`person:${i}`);
    join(`person:${i}`, interests[h % interests.length], SPOKE_COLOR, 1, 0.7);
    join(`person:${i}`, interests[(h >>> 10) % interests.length], SPOKE_COLOR, 1, 0.7);
  }
  myInterests.forEach((key) => join("you", key, YOU_LINK_COLOR, 1.2, 0.9));
  return { nodes, links };
}

export const networkKeys = (network: Network) => new Set(network.nodes.map((n) => n.key));
