import { brainLinks, sampleBrain, type BrainPoint } from "../brain/brain-shape";
import { palette } from "../theme";

export type StageSize = { width: number; height: number };
export type Point = { x: number; y: number };

export const HOLE = { x: 0.22, y: -0.32 } as const;
export const HOLE_RADIUS = 0.28;
export const BRAIN_SEED = 3;
export const BRAIN_SPACING = 0.16;
export const BRAIN_LINK = 0.26;
export const BRAIN_WIDTH_SHARE = 0.3;
export const BRAIN_HEIGHT_SHARE = 0.2;
export const BRAIN_CENTRE_SHARE = 0.27;
export const BRAIN_DOT = 0.037;
export const WEB_RADIUS = 0.214;
export const WEB_NODE = 0.039;
export const WEB_PERSON = 0.06;
export const WEB_TYPES = [palette.company, palette.skill, palette.skill, palette.school, palette.skill];

export const PHONE = { heightShare: 0.8, bottomShare: 0.05, aspect: 1 / 2.02, shrink: 0.5, flowFromShare: 0.4 } as const;

export type BrainFrame = { unit: number; centre: Point };

export function brainFrame(stage: StageSize): BrainFrame {
  const unit = Math.min(stage.width * BRAIN_WIDTH_SHARE, stage.height * BRAIN_HEIGHT_SHARE);
  return { unit, centre: { x: stage.width / 2, y: stage.height * BRAIN_CENTRE_SHARE } };
}

export function toStage(frame: BrainFrame, point: Point): Point {
  return { x: frame.centre.x + point.x * frame.unit, y: frame.centre.y + point.y * frame.unit };
}

export function flowStart(stage: StageSize): Point {
  const bottom = stage.height * (1 - PHONE.bottomShare);
  const shrunkHeight = stage.height * PHONE.heightShare * PHONE.shrink;
  return { x: stage.width / 2, y: bottom - shrunkHeight * (1 - PHONE.flowFromShare) };
}

export function chipTop(frame: BrainFrame): number {
  return frame.centre.y + frame.unit * 0.95 + 8;
}

const inHole = (p: BrainPoint) => Math.hypot(p.x - HOLE.x, p.y - HOLE.y) < HOLE_RADIUS;

export function webOffsets(unit: number): Point[] {
  return WEB_TYPES.map((_, i) => {
    const angle = ((-90 + i * 72) * Math.PI) / 180;
    return { x: Math.cos(angle) * WEB_RADIUS * unit, y: Math.sin(angle) * WEB_RADIUS * unit };
  });
}

export type BrainLayout = {
  dots: Point[];
  links: [Point, Point][];
  hole: Point;
  bridges: [Point, Point][];
};

function nearest(points: Point[], from: Point): Point {
  return points.reduce((best, p) => (Math.hypot(p.x - from.x, p.y - from.y) < Math.hypot(best.x - from.x, best.y - from.y) ? p : best));
}

export function buildBrainLayout(frame: BrainFrame): BrainLayout {
  const points = sampleBrain(BRAIN_SEED, BRAIN_SPACING);
  const kept = points.filter((p) => !inHole(p));
  const dots = kept.map((p) => toStage(frame, p));
  const links = brainLinks(kept, BRAIN_LINK).map(([a, b]) => [dots[a], dots[b]] as [Point, Point]);
  const hole = toStage(frame, HOLE);
  const bridges = webOffsets(frame.unit).map((offset) => {
    const from = { x: hole.x + offset.x, y: hole.y + offset.y };
    return [from, nearest(dots, from)] as [Point, Point];
  });
  return { dots, links, hole, bridges };
}
