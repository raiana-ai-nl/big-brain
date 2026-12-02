import type { NodeKind } from "@/features/dashboard/load-graph";
import { brainFrame, buildBrainLayout, HOLE_RADIUS, type Point, type StageSize } from "@/features/onboarding/story-two/layout";

export const PERSON_RADIUS = 14;
export const NODE_RADIUS = 6.5;
const RINGS = [0.56, 0.9];
const LIFTED_CENTRE_SHARE = 0.72;
const LIFTED_REACH_SHARE = 0.16;
const HOLE_FIT = 0.85;

export type GraphNode = { kind: NodeKind; offset: Point };

export type JoinLayout = {
  dots: Point[];
  links: [Point, Point][];
  hole: Point;
  holeRadius: number;
  bridges: [Point, Point][];
  nodes: GraphNode[];
  start: { centre: Point; scale: number };
  lifted: { centre: Point; scale: number };
  landed: { centre: Point; scale: number };
};

function ringOffsets(count: number, reach: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
    const distance = reach * RINGS[i % RINGS.length];
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
  });
}

function nearest(points: Point[], from: Point): Point {
  return points.reduce((best, p) => (Math.hypot(p.x - from.x, p.y - from.y) < Math.hypot(best.x - from.x, best.y - from.y) ? p : best));
}

// The graph is drawn at full size (reach = 1) and scaled at each stage: dashboard size, lifted below the brain, landed in its hole.
export function buildJoinLayout(stage: StageSize, kinds: NodeKind[]): JoinLayout {
  const frame = brainFrame(stage);
  const brain = buildBrainLayout(frame);
  const holeRadius = HOLE_RADIUS * frame.unit;
  const reach = Math.min(stage.width, stage.height) / 2 - NODE_RADIUS - 4;
  const offsets = ringOffsets(kinds.length, reach);
  const outer = reach * RINGS[1] + NODE_RADIUS;
  const landedScale = (holeRadius * HOLE_FIT) / outer;
  const landedOffsets = offsets.filter((_, i) => i % 2 === 0).slice(0, 6);
  const bridges = landedOffsets.map((o) => {
    const from = { x: brain.hole.x + o.x * landedScale, y: brain.hole.y + o.y * landedScale };
    return [from, nearest(brain.dots, from)] as [Point, Point];
  });
  return {
    dots: brain.dots,
    links: brain.links,
    hole: brain.hole,
    holeRadius,
    bridges,
    nodes: kinds.map((kind, i) => ({ kind, offset: offsets[i] })),
    start: { centre: { x: stage.width / 2, y: stage.height / 2 }, scale: 1 },
    lifted: { centre: { x: stage.width / 2, y: stage.height * LIFTED_CENTRE_SHARE }, scale: (stage.height * LIFTED_REACH_SHARE) / outer },
    landed: { centre: brain.hole, scale: landedScale },
  };
}
