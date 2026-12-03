import type { GraphFacts } from "@/features/met/connected/connection-summary";
import { nameKey } from "@/linkedin/profile-graph";

export type CommonKind = "goal" | "interest" | "skill";

export type CommonThing = { name: string; kind: CommonKind; why: string };

// What two graphs have in common, and how much each has on its own.
export type Comparison = { common: CommonThing[]; onlyMine: number; onlyTheirs: number; goalLine: string | null };

// The goal each one would like the other to have: someone hiring and someone looking for a job meet.
const COMPLEMENT: Record<string, string> = { hiring: "looking for a job", "looking for a job": "hiring" };
const PHRASE: Record<string, string> = {
  hiring: "hiring",
  "looking for a job": "looking for a job",
  "finding a co-founder": "looking for a co-founder",
  learning: "here to learn",
  "meeting investors": "meeting investors",
  "just networking": "here to network",
};

const key = (name: string) => nameKey(name) ?? "";
const phrase = (goal: string) => PHRASE[key(goal)] ?? key(goal);
const total = (facts: GraphFacts) => facts.skills.length + facts.interests.length + facts.goals.length + facts.companies.length + facts.schools.length;

function sharedNames(mine: string[], theirs: string[]): string[] {
  const theirKeys = new Set(theirs.map(key));
  // Each name once, even when a list holds two spellings of it.
  const seen = new Set<string>();
  return mine.filter((name) => theirKeys.has(key(name)) && !seen.has(key(name)) && Boolean(seen.add(key(name))));
}

// One goal pair at most: what you look for meeting what they look for, or the same goal for both.
function goalMatch(mine: string[], theirs: string[], them: string): { thing: CommonThing; line: string } | null {
  for (const goal of mine) {
    const wanted = COMPLEMENT[key(goal)];
    const other = wanted && theirs.find((g) => key(g) === wanted);
    if (other) return { thing: { name: `${goal} ↔ ${other}`, kind: "goal", why: `What you look for meets what ${them} looks for` }, line: `You are ${phrase(goal)} and ${them} is ${phrase(other)}` };
  }
  const same = sharedNames(mine, theirs)[0];
  return same ? { thing: { name: same, kind: "goal", why: "You are both here for this" }, line: `You and ${them} are both ${phrase(same)}` } : null;
}

// Compares your graph with someone else's: goals that meet, interests you both picked, skills you both have.
export function compare(mine: GraphFacts, theirs: GraphFacts, them: string): Comparison {
  const goal = goalMatch(mine.goals, theirs.goals, them);
  const interests = sharedNames(mine.interests, theirs.interests).map((name): CommonThing => ({ name, kind: "interest", why: "Interest · you both picked it" }));
  const skills = sharedNames(mine.skills, theirs.skills).map((name): CommonThing => ({ name, kind: "skill", why: "Skill · you both have it" }));
  const common = [...(goal ? [goal.thing] : []), ...interests, ...skills];
  const sharedFacts = interests.length + skills.length + (goal ? 1 : 0);
  return {
    common,
    onlyMine: Math.max(0, total(mine) - sharedFacts),
    onlyTheirs: Math.max(0, total(theirs) - sharedFacts),
    goalLine: goal?.line ?? null,
  };
}

// Interests and skills of someone else that you also have, for marking them on their card.
export function sharedKeys(mine: Pick<GraphFacts, "interests" | "skills">): Set<string> {
  return new Set([...mine.interests, ...mine.skills].map(key));
}

export const isShared = (keys: Set<string>, name: string) => keys.has(key(name));
