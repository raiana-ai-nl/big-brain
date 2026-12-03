import type { DashboardNode, NodeKind } from "./load-graph";

export type Point = { x: number; y: number };
export type Placed = { node: DashboardNode; x: number; y: number };
export type Cluster = { kind: NodeKind; name: string; count: number };
export type GraphLayout = { centre: Point; placed: Placed[] };

const CLUSTER_ORDER: { kind: NodeKind; name: string }[] = [
  { kind: "skill", name: "Skills" },
  { kind: "interest", name: "Interests" },
  { kind: "company", name: "Work" },
  { kind: "school", name: "Studies" },
  { kind: "target", name: "Looking for" },
  { kind: "language", name: "Languages" },
  { kind: "certification", name: "Certifications" },
  { kind: "award", name: "Awards" },
  { kind: "publication", name: "Publications" },
];

const RINGS = [0.6, 0.98];
const CLUSTER_GAP = 0.9;
const EDGE_PADDING = 12;
const FOCUS_PERSON_X = 36;
const FOCUS_REACH = 0.34;
const FOCUS_PADDING = 26;
const FOCUS_BEND = 1.25;

export function clustersOf(nodes: DashboardNode[]): Cluster[] {
  return CLUSTER_ORDER.map(({ kind, name }) => ({ kind, name, count: nodes.filter((node) => node.kind === kind).length })).filter(
    (cluster) => cluster.count > 0,
  );
}

export function placeByCluster(nodes: DashboardNode[], width: number, height: number): GraphLayout {
  const centre = { x: width / 2, y: height / 2 };
  const others = CLUSTER_ORDER.flatMap(({ kind }) => nodes.filter((node) => node.kind === kind));
  if (width === 0 || height === 0 || others.length === 0) return { centre, placed: [] };

  const clusterCount = new Set(others.map((node) => node.kind)).size;
  const step = (2 * Math.PI) / (others.length + clusterCount * CLUSTER_GAP);
  const reach = Math.min(width, height) / 2 - EDGE_PADDING;
  let angle = -Math.PI / 2;
  let indexInCluster = 0;

  const placed = others.map((node, i) => {
    const startsCluster = i > 0 && node.kind !== others[i - 1].kind;
    if (startsCluster) {
      angle += step * CLUSTER_GAP;
      indexInCluster = 0;
    }
    const distance = reach * RINGS[indexInCluster % RINGS.length];
    const point = { node, x: centre.x + distance * Math.cos(angle), y: centre.y + distance * Math.sin(angle) };
    angle += step;
    indexInCluster += 1;
    return point;
  });
  return { centre, placed };
}

function fanRow(index: number, count: number, height: number): number {
  if (count === 1) return height / 2;
  return FOCUS_PADDING + ((height - FOCUS_PADDING * 2) * index) / (count - 1);
}

export function fanOut(layout: GraphLayout, kind: NodeKind, width: number, height: number): GraphLayout {
  const centre = { x: FOCUS_PERSON_X, y: height / 2 };
  const reach = width * FOCUS_REACH;
  const members = layout.placed.filter((p) => p.node.kind === kind);
  const fanned = new Map(
    members.map((p, i) => {
      const y = fanRow(i, members.length, height);
      const lift = (y - centre.y) / ((height / 2) * FOCUS_BEND);
      return [p.node.id, { x: centre.x + reach * Math.sqrt(1 - lift * lift), y }];
    }),
  );
  const shift = { x: centre.x - layout.centre.x, y: centre.y - layout.centre.y };
  const placed = layout.placed.map((p) => ({ node: p.node, ...(fanned.get(p.node.id) ?? { x: p.x + shift.x, y: p.y + shift.y }) }));
  return { centre, placed };
}
