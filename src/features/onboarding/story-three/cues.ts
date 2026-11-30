export const STORY_THREE_DURATION = 8;

export const CUE = {
  headline: 0.15,
  subtitle: 0.55,
  notice: 0.7,
  brain: 0.8,
  agents: 1.1,
  match: 3.8,
  push: 5.0,
  secure: 5.3,
} as const;

export const COMPARISONS = [
  { at: 1.5, score: 38 },
  { at: 2.0, score: 54 },
  { at: 2.5, score: 63 },
  { at: 3.0, score: 71 },
] as const;

export const MATCH_SCORE = 92;
export const AGENT_COUNT = 4;
export const AGENT_HOP = 0.42;
export const AGENT_STAGGER = 0.25;
export const COMPARE_SHOW = 0.9;
export const MATCH_TRACE = 0.8;
export const MATCH_FOCUS = 0.5;
export const PUSH_SHRINK = 0.1;
export const PUSH_DROP = 0.12;
export const PUSH_MOVE = 0.7;
