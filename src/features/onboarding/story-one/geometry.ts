import { palette } from "../theme";

export const STAGE = { width: 300, height: 250 } as const;
export const CENTRE = { x: 150, y: 118 } as const;
export const RING_RADIUS = 112;
export const PERSON_RADIUS = 17;
export const ENTITY_RADIUS = 7.5;
export const LABEL_GAP = 21;

export type EntityNode = {
  label: string;
  color: string;
  x: number;
  y: number;
  labelAbove: boolean;
};

export const ENTITIES: EntityNode[] = [
  { label: "Helix Medical", color: palette.company, x: 150, y: 32, labelAbove: true },
  { label: "Figma", color: palette.skill, x: 231.8, y: 91.4, labelAbove: false },
  { label: "UX research", color: palette.skill, x: 200.6, y: 187.6, labelAbove: false },
  { label: "Delta University", color: palette.school, x: 99.4, y: 187.6, labelAbove: false },
  { label: "Product design", color: palette.skill, x: 68.2, y: 91.4, labelAbove: false },
];

export const LOCK_OFFSET = 7;
export const PERSON_LOCK_OFFSET = 13;

export const VEIL = { x: 6, y: 2, width: 288, height: 234, radius: 26 } as const;
export const BIG_LOCK_RADIUS = 30;

export const MINI_PHONE = {
  centreX: 84,
  centreY: 118,
  viewWidth: 80,
  viewHeight: 156,
  height: 137,
} as const;

export const MINI_PHONE_SCALE = MINI_PHONE.height / MINI_PHONE.viewHeight;
export const ABSORB_SCALE = 0.05;
