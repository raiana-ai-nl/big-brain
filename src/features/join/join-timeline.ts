export const CUE = {
  lift: 0,
  anon: 0.3,
  flow: 1.6,
  merge: 3.4,
  done: 3.9,
} as const;

export const HOLD_AT = CUE.flow;
export const END = 4.8;
export const FLOW_SECONDS = CUE.merge - CUE.flow;
export const LIFT_SECONDS = 0.7;
export const SCRAMBLE_SECONDS = 1.0;
