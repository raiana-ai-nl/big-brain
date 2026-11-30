import { brainLinks, mulberry32, sampleBrain, type BrainPoint } from "../brain/brain-shape";
import { palette } from "../theme";
import { AGENT_COUNT, COMPARISONS } from "./cues";

export type GraphNode = BrainPoint & { person: boolean; color: string };

export type MatchGraph = {
  nodes: GraphNode[];
  links: [number, number][];
  you: number;
  match: number;
  matchPath: number[];
  compared: number[];
  agentWalks: number[][];
};

const SEED = 21;
const SPACING = 0.13;
const LINK = 0.21;
const PERSON_SHARE = 0.3;
const MIN_YOU_LINKS = 3;
const MATCH_MIN_NODES = 4;
const MATCH_MAX_NODES = 7;
const AGENT_STEPS = 40;
const RECENT_MEMORY = 4;
const PREFER_PEOPLE = 0.6;
const YOU_HINT = { x: -0.15, y: -0.05 };
const ENTITY_COLORS = [palette.skill, palette.company, palette.school];

function neighbours(links: [number, number][], count: number): number[][] {
  const adjacency: number[][] = Array.from({ length: count }, () => []);
  links.forEach(([a, b]) => {
    adjacency[a].push(b);
    adjacency[b].push(a);
  });
  return adjacency;
}

function shortestPaths(adjacency: number[][], from: number): Map<number, number> {
  const previous = new Map<number, number>([[from, -1]]);
  const queue = [from];
  while (queue.length) {
    const current = queue.shift()!;
    adjacency[current].forEach((next) => {
      if (previous.has(next)) return;
      previous.set(next, current);
      queue.push(next);
    });
  }
  return previous;
}

function pathTo(previous: Map<number, number>, target: number): number[] {
  const path: number[] = [];
  for (let at = target; at !== -1; at = previous.get(at)!) path.unshift(at);
  return path;
}

function pickYou(nodes: GraphNode[], adjacency: number[][]): number {
  const distance = (i: number) => Math.hypot(nodes[i].x - YOU_HINT.x, nodes[i].y - YOU_HINT.y);
  const people = nodes.map((_, i) => i).filter((i) => nodes[i].person && adjacency[i].length >= MIN_YOU_LINKS);
  return people.reduce((best, i) => (distance(i) < distance(best) ? i : best));
}

function pickMatch(nodes: GraphNode[], you: number, reachable: number[], fromYou: Map<number, number>): number {
  const distance = (i: number) => Math.hypot(nodes[i].x - nodes[you].x, nodes[i].y - nodes[you].y);
  const hops = (i: number) => pathTo(fromYou, i).length;
  const inRange = reachable.filter((i) => hops(i) >= MATCH_MIN_NODES && hops(i) <= MATCH_MAX_NODES);
  const pool = inRange.length ? inRange : reachable;
  return pool.reduce((best, i) => (distance(i) > distance(best) ? i : best));
}

function walk(adjacency: number[][], nodes: GraphNode[], random: () => number): number[] {
  const path = [Math.floor(random() * nodes.length)];
  for (let step = 0; step < AGENT_STEPS; step++) {
    const here = path[path.length - 1];
    const recent = path.slice(-RECENT_MEMORY);
    const fresh = adjacency[here].filter((n) => !recent.includes(n));
    const pool = fresh.length ? fresh : adjacency[here];
    if (!pool.length) break;
    const people = pool.filter((n) => nodes[n].person);
    const choices = people.length && random() < PREFER_PEOPLE ? people : pool;
    path.push(choices[Math.floor(random() * choices.length)]);
  }
  return path;
}

export function buildMatchGraph(): MatchGraph {
  const random = mulberry32(SEED);
  const nodes: GraphNode[] = sampleBrain(SEED, SPACING).map((point) => {
    const person = random() < PERSON_SHARE;
    return { ...point, person, color: person ? palette.person : ENTITY_COLORS[Math.floor(random() * ENTITY_COLORS.length)] };
  });
  const links = brainLinks(nodes, LINK);
  const adjacency = neighbours(links, nodes.length);
  const you = pickYou(nodes, adjacency);
  const fromYou = shortestPaths(adjacency, you);
  const reachable = nodes.map((_, i) => i).filter((i) => i !== you && nodes[i].person && fromYou.has(i));
  const match = pickMatch(nodes, you, reachable, fromYou);
  const others = reachable.filter((i) => i !== match).sort(() => random() - 0.5);
  const compared = COMPARISONS.map((_, i) => others[i % others.length]);
  const agentWalks = Array.from({ length: AGENT_COUNT }, () => walk(adjacency, nodes, random));
  return { nodes, links, you, match, matchPath: pathTo(fromYou, match), compared, agentWalks };
}
