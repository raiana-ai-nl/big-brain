import { PaintStyle, Skia, StrokeCap, type SkCanvas, type SkPaint } from "@shopify/react-native-skia";

import { palette } from "@/features/onboarding/theme";

import { INTAKE, type Intake, type Member, type Packet } from "./intake-data";

export type Size = { width: number; height: number };
type Point = { x: number; y: number };

export const MATCH = { start: INTAKE.end + 1.5, duration: 6.5, fade: 0.6, trace: 1.4, toastIn: 1.3, toastOut: 0.9 } as const;
export const FORMED_BRAIN_TIME = MATCH.start - 0.2;

const START_SCALE = 0.82;
const BREATHE = 0.008;
const PERSON_RADIUS = 6.5;
const ENTITY_RADIUS = 2.4;
const ENTITY_MAX_RADIUS = 4.5;
const HUB_DEGREE = 5;
const POP = 0.4;
const SPAWN_REACH = 0.75;
const TRAIL = 0.12;
const TRAIL_STEPS = 5;
const MATCH_VEIL = 0.74;
const EDGE_ALPHA = 0.12;
const LONG_EDGE_ALPHA = 0.05;
const LONG_SPAN = 0.55;
const GLOW_ALPHA = 0.5;
const SCAFFOLD_FADE = 0.6;
const SCAFFOLD_DOT = 2.2;
const SCAFFOLD_DOT_COLOR = "#c3c8d3";
const SCAFFOLD_LINK_COLOR = "#d6dae2";

const COLOR = {
  ink: palette.ink,
  surface: palette.surface,
  person: palette.person,
} as const;

function clamp01(v: number): number {
  "worklet";
  return Math.max(0, Math.min(1, v));
}

function easeOut(u: number): number {
  "worklet";
  return 1 - Math.pow(1 - u, 3);
}

function easeInOut(u: number): number {
  "worklet";
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function paintWith(paint: SkPaint, color: string, alpha: number, strokeWidth = 0): SkPaint {
  "worklet";
  paint.setColor(Skia.Color(color));
  paint.setAlphaf(alpha);
  paint.setStyle(strokeWidth > 0 ? PaintStyle.Stroke : PaintStyle.Fill);
  paint.setStrokeWidth(strokeWidth);
  return paint;
}

function growth(t: number): number {
  "worklet";
  const breathe = t > INTAKE.end ? 1 + BREATHE * Math.sin((t - INTAKE.end) * 1.4) : 1;
  return (START_SCALE + (1 - START_SCALE) * easeOut(clamp01(t / INTAKE.end))) * breathe;
}

function project(points: Point[], size: Size, t: number): Point[] {
  "worklet";
  const unit = Math.min(size.width / 2.3, size.height / 1.9);
  const g = growth(t);
  const cx = size.width / 2 + 0.05 * unit * g;
  const cy = size.height / 2 - 0.04 * unit * g;
  return points.map((point) => ({ x: cx + point.x * unit * g, y: cy + point.y * unit * g }));
}

function drawScaffold(canvas: SkCanvas, intake: Intake, t: number, size: Size, paint: SkPaint): void {
  "worklet";
  const alpha = clamp01(t / SCAFFOLD_FADE);
  const points = project(intake.scaffold.points, size, t);
  paintWith(paint, SCAFFOLD_LINK_COLOR, alpha, 0.8);
  for (const [a, b] of intake.scaffold.links) canvas.drawLine(points[a].x, points[a].y, points[b].x, points[b].y, paint);
  paintWith(paint, SCAFFOLD_DOT_COLOR, alpha);
  for (const point of points) canvas.drawCircle(point.x, point.y, SCAFFOLD_DOT, paint);
}

function curvePoint(a: Point, b: Point, bend: number, u: number): Point {
  "worklet";
  const cx = (a.x + b.x) / 2 - (b.y - a.y) * bend;
  const cy = (a.y + b.y) / 2 + (b.x - a.x) * bend;
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * cx + u * u * b.x, y: v * v * a.y + 2 * v * u * cy + u * u * b.y };
}

function strokeCurve(canvas: SkCanvas, a: Point, b: Point, bend: number, paint: SkPaint): void {
  "worklet";
  const control = { x: (a.x + b.x) / 2 - (b.y - a.y) * bend, y: (a.y + b.y) / 2 + (b.x - a.x) * bend };
  const path = Skia.PathBuilder.Make().moveTo(a.x, a.y).quadTo(control.x, control.y, b.x, b.y).detach();
  canvas.drawPath(path, paint);
}

function spawnPoint(size: Size, angle: number): Point {
  "worklet";
  const reach = Math.max(size.width, size.height) * SPAWN_REACH;
  return { x: size.width / 2 + Math.cos(angle) * reach, y: size.height / 2 + Math.sin(angle) * reach };
}

function flightProgress(packet: Packet, member: Member, t: number): number {
  "worklet";
  return (t - packet.depart - member.delay) / INTAKE.flight;
}

function memberPosition(packet: Packet, member: Member, t: number, pos: Point[], size: Size): Point | null {
  "worklet";
  const target = pos[member.node];
  if (t >= member.land) return target;
  const u = flightProgress(packet, member, t);
  if (u <= 0) return null;
  return curvePoint(spawnPoint(size, packet.angle), target, packet.bend, easeInOut(u));
}

function nodeRadius(isPerson: boolean, links: number): number {
  "worklet";
  if (isPerson) return PERSON_RADIUS;
  return Math.min(ENTITY_MAX_RADIUS, ENTITY_RADIUS + Math.sqrt(links) * 0.45);
}

function drawRelationships(canvas: SkCanvas, intake: Intake, t: number, pos: Point[], size: Size, degree: number[], paint: SkPaint): void {
  "worklet";
  for (const rel of intake.rels) {
    const packet = intake.packets[rel.packet];
    const a = memberPosition(packet, packet.members[0], t, pos, size);
    const b = memberPosition(packet, packet.members[rel.to], t, pos, size);
    if (!a || !b) continue;
    const color = intake.nodes[rel.b].color;
    if (t < rel.start) {
      canvas.drawLine(a.x, a.y, b.x, b.y, paintWith(paint, color, 0.5, 1.2));
      continue;
    }
    degree[rel.a]++;
    degree[rel.b]++;
    const settledAlpha = rel.span > LONG_SPAN ? LONG_EDGE_ALPHA : EDGE_ALPHA;
    strokeCurve(canvas, a, b, rel.bend, paintWith(paint, COLOR.ink, settledAlpha, 1.1));
    const glow = clamp01(1 - (t - rel.start) / INTAKE.edgeGlow);
    if (glow > 0) strokeCurve(canvas, a, b, rel.bend, paintWith(paint, color, GLOW_ALPHA * glow, 1.6));
  }
}

function drawNode(canvas: SkCanvas, intake: Intake, index: number, t: number, pos: Point[], degree: number[], alpha: number, paint: SkPaint): void {
  "worklet";
  const node = intake.nodes[index];
  const isPerson = node.type === "person";
  const radius = nodeRadius(isPerson, degree[index]) * easeOut(clamp01((t - node.arrive) / POP));
  const at = pos[index];
  if (!isPerson && degree[index] >= HUB_DEGREE) canvas.drawCircle(at.x, at.y, radius + 3, paintWith(paint, node.color, 0.16 * alpha));
  canvas.drawCircle(at.x, at.y, radius, paintWith(paint, node.color, alpha));
  canvas.drawCircle(at.x, at.y, radius, paintWith(paint, COLOR.surface, alpha, 1.5));
}

function drawNodes(canvas: SkCanvas, intake: Intake, t: number, pos: Point[], degree: number[], paint: SkPaint): void {
  "worklet";
  intake.nodes.forEach((node, index) => {
    if (t >= node.arrive) drawNode(canvas, intake, index, t, pos, degree, 1, paint);
  });
}

function drawPulse(canvas: SkCanvas, at: Point, age: number, color: string, size: number, paint: SkPaint): void {
  "worklet";
  const u = clamp01(age / INTAKE.pulse);
  canvas.drawCircle(at.x, at.y, 4 + easeOut(u) * size, paintWith(paint, color, (1 - u) * 0.55, 1.3));
}

function drawTrail(canvas: SkCanvas, start: Point, target: Point, bend: number, u: number, color: string, paint: SkPaint): void {
  "worklet";
  for (let s = 0; s < TRAIL_STEPS; s++) {
    const a = curvePoint(start, target, bend, easeInOut(clamp01(u - TRAIL + (TRAIL * s) / TRAIL_STEPS)));
    const b = curvePoint(start, target, bend, easeInOut(clamp01(u - TRAIL + (TRAIL * (s + 1)) / TRAIL_STEPS)));
    canvas.drawLine(a.x, a.y, b.x, b.y, paintWith(paint, color, ((s + 1) / TRAIL_STEPS) * 0.6, 1.3));
  }
}

function drawPackets(canvas: SkCanvas, intake: Intake, t: number, pos: Point[], size: Size, paint: SkPaint): void {
  "worklet";
  for (const packet of intake.packets) {
    packet.members.forEach((member, j) => {
      const color = intake.nodes[member.node].color;
      const age = t - member.land;
      if (age >= 0) {
        if (age < INTAKE.pulse) drawPulse(canvas, pos[member.node], age, color, member.isNew ? 10 : 16, paint);
        return;
      }
      const u = flightProgress(packet, member, t);
      if (u <= 0) return;
      const start = spawnPoint(size, packet.angle);
      const target = pos[member.node];
      drawTrail(canvas, start, target, packet.bend, u, color, paint);
      const head = curvePoint(start, target, packet.bend, easeInOut(u));
      const radius = j === 0 ? PERSON_RADIUS : ENTITY_RADIUS;
      canvas.drawCircle(head.x, head.y, radius, paintWith(paint, color, 1));
      canvas.drawCircle(head.x, head.y, radius, paintWith(paint, COLOR.surface, 1, 1.2));
    });
  }
}

export function activeMatch(t: number, count: number): { index: number; phase: number } | null {
  "worklet";
  if (count === 0 || t < MATCH.start) return null;
  const elapsed = t - MATCH.start;
  const round = Math.floor(elapsed / MATCH.duration);
  return { index: round % count, phase: elapsed - round * MATCH.duration };
}

function partialCurve(canvas: SkCanvas, a: Point, b: Point, bend: number, from: number, to: number, paint: SkPaint): void {
  "worklet";
  const steps = 10;
  const builder = Skia.PathBuilder.Make();
  for (let s = 0; s <= steps; s++) {
    const p = curvePoint(a, b, bend, from + ((to - from) * s) / steps);
    if (s === 0) builder.moveTo(p.x, p.y);
    else builder.lineTo(p.x, p.y);
  }
  canvas.drawPath(builder.detach(), paint);
}

function drawPersonRing(canvas: SkCanvas, at: Point, phase: number, focus: number, paint: SkPaint): void {
  "worklet";
  const breathe = 1.5 * Math.sin(phase * 4);
  canvas.drawCircle(at.x, at.y, PERSON_RADIUS + 10 + breathe, paintWith(paint, COLOR.person, 0.14 * focus));
  canvas.drawCircle(at.x, at.y, PERSON_RADIUS + 4 + breathe * 0.5, paintWith(paint, COLOR.person, 0.85 * focus, 1.5));
}

function drawMatch(canvas: SkCanvas, intake: Intake, t: number, pos: Point[], size: Size, degree: number[], paint: SkPaint): void {
  "worklet";
  const active = activeMatch(t, intake.matches.length);
  if (!active) return;
  const match = intake.matches[active.index];
  const focus = Math.min(clamp01(active.phase / MATCH.fade), clamp01((MATCH.duration - active.phase) / MATCH.fade));
  canvas.drawRect(Skia.XYWHRect(0, 0, size.width, size.height), paintWith(paint, COLOR.surface, MATCH_VEIL * focus));
  const reach = easeInOut(clamp01((active.phase - MATCH.fade) / MATCH.trace));
  for (const entity of match.shared) {
    const fromA = intake.rels.find((rel) => rel.a === match.a && rel.b === entity);
    const fromB = intake.rels.find((rel) => rel.a === match.b && rel.b === entity);
    if (!fromA || !fromB) continue;
    paintWith(paint, intake.nodes[entity].color, focus, 2);
    paint.setStrokeCap(StrokeCap.Round);
    partialCurve(canvas, pos[fromA.a], pos[fromA.b], fromA.bend, 0, clamp01(reach * 2), paint);
    if (reach > 0.5) partialCurve(canvas, pos[fromB.a], pos[fromB.b], fromB.bend, 1 - clamp01(reach * 2 - 1), 1, paint);
  }
  [...match.shared, match.a, match.b].forEach((index) => drawNode(canvas, intake, index, t, pos, degree, focus, paint));
  drawPersonRing(canvas, pos[match.a], active.phase, focus, paint);
  drawPersonRing(canvas, pos[match.b], active.phase, focus, paint);
}

export function drawIntake(canvas: SkCanvas, intake: Intake, t: number, size: Size): void {
  "worklet";
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  const pos = project(intake.nodes, size, t);
  const degree = intake.nodes.map(() => 0);
  drawScaffold(canvas, intake, t, size, paint);
  drawRelationships(canvas, intake, t, pos, size, degree, paint);
  drawNodes(canvas, intake, t, pos, degree, paint);
  drawPackets(canvas, intake, t, pos, size, paint);
  drawMatch(canvas, intake, t, pos, size, degree, paint);
}
