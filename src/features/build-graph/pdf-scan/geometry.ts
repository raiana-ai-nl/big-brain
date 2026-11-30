import { palette } from "@/features/onboarding/theme";

export const STAGE = { width: 300, height: 196 } as const;

export const PAGE = { x: 22, y: 14, width: 114, height: 166, radius: 12 } as const;
export const AVATAR = { x: 42, y: 38, radius: 9 } as const;
export const NAME_BAR = { x: 57, y: 32, width: 58, height: 6 } as const;
export const HEADLINE_BAR = { x: 57, y: 42, width: 42, height: 4 } as const;
export const PDF_TAG = { x: 102, y: 162, width: 26, height: 12, radius: 4 } as const;

export const PERSON = { x: 228, y: 98, radius: 15 } as const;
export const ENTITY_RADIUS = 7;
export const ROW_HEIGHT = 5;

export const ROW_LEFT = 36;
const ROW_TOP = 64;
const ROW_STEP = 16;

const SCAN_TOP = PAGE.y + 10;
const SCAN_BOTTOM = PAGE.y + PAGE.height - 10;

export const TIMING = {
  loop: 6.4,
  pageIn: 0.4,
  scanStart: 0.5,
  scanDuration: 2.1,
  travel: 0.75,
  edgeDelay: 0.5,
  edgeDraw: 0.4,
  fadeStart: 5.3,
  fadeDuration: 0.6,
} as const;

function scannedAt(y: number): number {
  return TIMING.scanStart + ((y - SCAN_TOP) / (SCAN_BOTTOM - SCAN_TOP)) * TIMING.scanDuration;
}

export const SCAN = { top: SCAN_TOP, bottom: SCAN_BOTTOM } as const;
export const PERSON_SCANNED_AT = scannedAt(AVATAR.y);

export type PdfRow = {
  y: number;
  width: number;
  color: string;
  scannedAt: number;
  target: { x: number; y: number };
};

type RowSpec = { width: number; color: string; angle: number };

const ORBIT = 62;
const DEGREES = Math.PI / 180;

const ROWS_SPEC: RowSpec[] = [
  { width: 76, color: palette.company, angle: -90 },
  { width: 58, color: palette.skill, angle: -150 },
  { width: 68, color: palette.skill, angle: -30 },
  { width: 52, color: palette.school, angle: 30 },
  { width: 72, color: palette.company, angle: 150 },
  { width: 46, color: palette.skill, angle: 90 },
];

export const ROWS: PdfRow[] = ROWS_SPEC.map((spec, index) => {
  const y = ROW_TOP + index * ROW_STEP;
  return {
    y,
    width: spec.width,
    color: spec.color,
    scannedAt: scannedAt(y),
    target: {
      x: PERSON.x + ORBIT * Math.cos(spec.angle * DEGREES),
      y: PERSON.y + ORBIT * Math.sin(spec.angle * DEGREES),
    },
  };
});
