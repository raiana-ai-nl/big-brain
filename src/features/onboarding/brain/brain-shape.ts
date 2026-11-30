export type Lobe = "frontal" | "parietal" | "occipital" | "temporal" | "cerebellum" | "stem";

export type BrainPoint = { x: number; y: number; lobe: Lobe };

const FOLD = 0.04;
const SAMPLE_LEFT = -1.1;
const SAMPLE_WIDTH = 2.1;
const SAMPLE_TOP = -0.8;
const SAMPLE_HEIGHT = 1.7;

const sylvianFold = (x: number) => 0.2 - (x + 0.6) * 0.25;
const centralFold = (y: number) => -(y + 0.78) * 0.26;
const parietoOccipitalFold = (y: number) => 0.62 - (y + 0.6) * 0.21;

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cerebrumLobe(x: number, y: number): Lobe | null {
  const inTemporalSpan = x > -0.78 && x < 0.42;
  const sylvian = sylvianFold(x);
  if (inTemporalSpan && Math.abs(y - sylvian) < FOLD) return null;
  if (inTemporalSpan && y > sylvian) return "temporal";
  if (Math.abs(x - centralFold(y)) < FOLD) return null;
  if (x < centralFold(y)) return "frontal";
  if (Math.abs(x - parietoOccipitalFold(y)) < FOLD) return null;
  return x > parietoOccipitalFold(y) ? "occipital" : "parietal";
}

export function lobeOf(x: number, y: number): Lobe | null {
  const cerebrum = ((x + 0.05) / 1.0) ** 2 + ((y + 0.08) / 0.7) ** 2 <= 1 && y <= 0.4;
  const temporalBody = ((x + 0.12) / 0.62) ** 2 + ((y - 0.32) / 0.22) ** 2 <= 1;
  const stemLeft = 0.2 + (y - 0.35) * 0.15;
  const stem = y >= 0.47 && y <= 0.88 && x >= stemLeft && x <= stemLeft + 0.15;
  const cerebellum = ((x - 0.5) / 0.33) ** 2 + ((y - 0.56) / 0.17) ** 2 <= 1 && y >= 0.47;
  if (stem) return "stem";
  if (cerebellum) return x > stemLeft + 0.2 ? "cerebellum" : null;
  if (!cerebrum && !temporalBody) return null;
  if (y > 0.4) return x < 0.3 ? "temporal" : null;
  return cerebrumLobe(x, y);
}

export function sampleBrain(seed: number, spacing: number, attempts = 12000): BrainPoint[] {
  const random = mulberry32(seed);
  const points: BrainPoint[] = [];
  for (let i = 0; i < attempts; i++) {
    const x = SAMPLE_LEFT + random() * SAMPLE_WIDTH;
    const y = SAMPLE_TOP + random() * SAMPLE_HEIGHT;
    const lobe = lobeOf(x, y);
    if (!lobe) continue;
    if (points.some((p) => Math.hypot(p.x - x, p.y - y) < spacing)) continue;
    points.push({ x, y, lobe });
  }
  return points;
}

export function brainLinks(points: BrainPoint[], maxDistance: number): [number, number][] {
  const links: [number, number][] = [];
  points.forEach((a, i) => {
    points.forEach((b, j) => {
      if (j <= i || a.lobe !== b.lobe) return;
      if (Math.hypot(a.x - b.x, a.y - b.y) <= maxDistance) links.push([i, j]);
    });
  });
  return links;
}
