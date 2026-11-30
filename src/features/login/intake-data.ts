import { brainLinks, mulberry32, sampleBrain, type BrainPoint } from "@/features/onboarding/brain/brain-shape";
import { palette } from "@/features/onboarding/theme";

export type NodeType = "person" | "skill" | "company" | "school";

export type IntakeNode = { x: number; y: number; type: NodeType; color: string; label: string; arrive: number };
export type Member = { node: number; isNew: boolean; delay: number; land: number };
export type Fact = { type: NodeType; label: string };
export type Packet = { name: string; facts: Fact[]; members: Member[]; depart: number; land: number; angle: number; bend: number };
export type Relationship = { packet: number; to: number; a: number; b: number; start: number; bend: number; span: number };
export type Match = { a: number; b: number; shared: number[] };

export type Scaffold = { points: { x: number; y: number }[]; links: [number, number][] };
export type Intake = { nodes: IntakeNode[]; packets: Packet[]; rels: Relationship[]; matches: Match[]; scaffold: Scaffold };

export const INTAKE = {
  firstDepart: 0.3,
  end: 7,
  flight: 1.1,
  trainGap: 0.1,
  edgeGlow: 0.7,
  pulse: 0.7,
} as const;

const SCAFFOLD_LINK = 0.26;

const SEED = 5;
const SPACING = 0.16;
const ORDER_NOISE = 0.2;
const ORDER_CENTRE = { x: -0.1, y: -0.05 };
const SCHOOL_CHANCE = 0.5;
const POPULARITY = 0.9;
const MATCH_LIMIT = 6;
const MATCH_MIN_SHARED = 2;

const NAMES = ["Ana", "Bram", "Chen", "Daan", "Eva", "Femke", "Gabriel", "Hana", "Ilse", "Jonas", "Kofi", "Lena", "Mateo", "Noor", "Omar", "Priya", "Quinn", "Rosa", "Sven", "Tara", "Uma", "Victor", "Wen", "Ximena", "Yusuf", "Zoe", "Aiko", "Bas", "Carla", "Dev", "Elif", "Finn", "Gia", "Hugo", "Iris", "Jules", "Kai", "Luca", "Mila", "Nils", "Olga", "Pim", "Rafa", "Sara", "Timo", "Vera"];
const SKILLS = ["Python", "Cypher", "TypeScript", "React Native", "SQL", "Machine learning", "Data modeling", "Product design", "Swift", "Rust", "UX research", "Kubernetes", "Regulatory affairs", "Clinical evaluation", "GraphQL", "Statistics", "Go", "Figma"];
const COMPANIES = ["Helix Medical", "Northwind Labs", "Orbit Pay", "Tidewater AI", "Kestrel Systems", "Lumen Health", "Fjord Data", "Copperleaf", "Atlas Robotics", "Brightline"];
const SCHOOLS = ["Delta University", "Harbor Institute", "Northgate College", "Westbrook University", "Polder Tech", "Lakeside Academy"];

const TYPE_COLOR: Record<NodeType, string> = {
  person: palette.person,
  skill: palette.skill,
  company: palette.company,
  school: palette.school,
};

type Slot = { x: number; y: number; taken: boolean };

function orderedSlots(points: BrainPoint[], random: () => number): Slot[] {
  return points
    .map((p) =>({ slot: { x: p.x, y: p.y, taken: false }, key: Math.hypot(p.x - ORDER_CENTRE.x, p.y - ORDER_CENTRE.y) + random() * ORDER_NOISE }))
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.slot);
}

function pickPopular(pool: string[], exclude: Set<string>, random: () => number): string {
  const weights = pool.map((item, rank) => (exclude.has(item) ? 0 : 1 / Math.pow(rank + 1, POPULARITY)));
  let roll = random() * weights.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0 && weights[i] > 0) return pool[i];
  }
  return pool.find((item) => !exclude.has(item))!;
}

function personFacts(random: () => number): Fact[] {
  const skills = new Set<string>();
  const skillCount = 2 + Math.floor(random() * 2);
  for (let i = 0; i < skillCount; i++) skills.add(pickPopular(SKILLS, skills, random));
  const facts: Fact[] = [...skills].map((label) => ({ type: "skill", label }));
  facts.push({ type: "company", label: pickPopular(COMPANIES, new Set(), random) });
  if (random() < SCHOOL_CHANCE) facts.push({ type: "school", label: pickPopular(SCHOOLS, new Set(), random) });
  return facts;
}

function nearestFree(slots: Slot[], origin: Slot): Slot | null {
  let best: Slot | null = null;
  let bestDistance = Infinity;
  for (const slot of slots) {
    if (slot.taken) continue;
    const distance = Math.hypot(slot.x - origin.x, slot.y - origin.y);
    if (distance < bestDistance) {
      best = slot;
      bestDistance = distance;
    }
  }
  if (best) best.taken = true;
  return best;
}

function buildGraph(points: BrainPoint[], random: () => number) {
  const slots = orderedSlots(points, random);
  const nodes: IntakeNode[] = [];
  const packets: Omit<Packet, "depart" | "land" | "angle" | "bend">[] = [];
  const registry = new Map<string, number>();
  const addNode = (slot: Slot, type: NodeType, label: string) => {
    nodes.push({ x: slot.x, y: slot.y, type, color: TYPE_COLOR[type], label, arrive: Infinity });
    return nodes.length - 1;
  };

  for (const name of NAMES) {
    const home = slots.find((slot) => !slot.taken);
    if (!home) break;
    home.taken = true;
    const members: Member[] = [{ node: addNode(home, "person", name), isNew: true, delay: 0, land: 0 }];
    const facts = personFacts(random);
    for (const fact of facts) {
      const key = `${fact.type}:${fact.label}`;
      const known = registry.get(key);
      if (known !== undefined) {
        members.push({ node: known, isNew: false, delay: 0, land: 0 });
        continue;
      }
      const slot = nearestFree(slots, home);
      if (!slot) continue;
      const index = addNode(slot, fact.type, fact.label);
      registry.set(key, index);
      members.push({ node: index, isNew: true, delay: 0, land: 0 });
    }
    packets.push({ name, facts, members });
  }
  return { nodes, packets };
}

function schedule(nodes: IntakeNode[], drafts: ReturnType<typeof buildGraph>["packets"], random: () => number) {
  const last = Math.max(1, drafts.length - 1);
  const rels: Relationship[] = [];
  const packets: Packet[] = drafts.map((draft, index) => {
    const depart = INTAKE.firstDepart + (INTAKE.end - INTAKE.flight - INTAKE.firstDepart) * (index / last);
    const members = draft.members.map((member, j) => {
      const delay = j * INTAKE.trainGap;
      const land = depart + delay + INTAKE.flight;
      if (member.isNew) nodes[member.node].arrive = land;
      return { ...member, delay, land };
    });
    for (let j = 1; j < members.length; j++) {
      const a = members[0].node;
      const b = members[j].node;
      const span = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
      rels.push({ packet: index, to: j, a, b, start: members[j].land, bend: (random() - 0.5) * 0.3, span });
    }
    return { ...draft, members, depart, land: members[0].land, angle: random() * Math.PI * 2, bend: (random() - 0.5) * 0.5 };
  });
  return { packets, rels };
}

function findMatches(nodes: IntakeNode[], rels: Relationship[]): Match[] {
  const linked = nodes.map(() => new Set<number>());
  rels.forEach((rel) => linked[rel.a].add(rel.b));
  const people = nodes.map((_, i) => i).filter((i) => nodes[i].type === "person");
  const candidates: (Match & { score: number })[] = [];
  people.forEach((a, index) => {
    people.slice(index + 1).forEach((b) => {
      const shared = [...linked[a]].filter((entity) => linked[b].has(entity));
      if (shared.length < MATCH_MIN_SHARED) return;
      const kinds = new Set(shared.map((entity) => nodes[entity].type)).size;
      candidates.push({ a, b, shared, score: shared.length + kinds });
    });
  });
  candidates.sort((x, y) => y.score - x.score);
  const used = new Set<number>();
  const picked: Match[] = [];
  for (const { a, b, shared } of candidates) {
    if (picked.length >= MATCH_LIMIT) break;
    if (used.has(a) || used.has(b)) continue;
    used.add(a);
    used.add(b);
    picked.push({ a, b, shared });
  }
  return picked;
}

export function buildIntake(): Intake {
  const random = mulberry32(SEED);
  const points = sampleBrain(SEED, SPACING);
  const { nodes, packets: drafts } = buildGraph(points, random);
  const { packets, rels } = schedule(nodes, drafts, random);
  const scaffold = { points: points.map(({ x, y }) => ({ x, y })), links: brainLinks(points, SCAFFOLD_LINK) };
  return { nodes, packets, rels, matches: findMatches(nodes, rels), scaffold };
}

function joinWithAnd(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function matchReason(intake: Intake, match: Match): string {
  const labelsOf = (type: NodeType) => match.shared.filter((e) => intake.nodes[e].type === type).map((e) => intake.nodes[e].label);
  const reasons: string[] = [];
  const skills = labelsOf("skill");
  if (skills.length) reasons.push(`both know ${joinWithAnd(skills)}`);
  labelsOf("company").forEach((company) => reasons.push(`both worked at ${company}`));
  labelsOf("school").forEach((school) => reasons.push(`both studied at ${school}`));
  const text = reasons.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
