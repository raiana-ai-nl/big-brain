import type { SuggestionCandidate } from "@/features/assistant";
import type { CloudWord } from "@/features/events/event-status";
import type { MyProfile } from "@/linkedin/my-profile";
import { nameKey } from "@/linkedin/profile-graph";

import type { EventKnowledge } from "./event-knowledge";

export type Candidate = SuggestionCandidate & { mentioned: boolean };

const MAX_CANDIDATES = 8;
const BRIDGE_WEIGHT = 3;
const MENTION_BONUS = 20;

type Bridge = NonNullable<SuggestionCandidate["bridge"]>;

const PLURAL = /(?<=\w)s$/;

// The same topic in singular and plural ("Knowledge graph", "Knowledge graphs") is one topic.
const key = (name: string) => (nameKey(name) ?? "").replace(PLURAL, "");

// For each topic the person doesn't have, the strongest link to one they do have, from the topics people share.
function bridgesFrom(knowledge: EventKnowledge, mine: Set<string>): Map<string, Bridge> {
  const bridges = new Map<string, Bridge>();
  const keep = (from: string, to: string, people: number) => {
    if (people === 0 || !mine.has(key(from)) || mine.has(key(to))) return;
    const current = bridges.get(key(to));
    if (!current || people > current.people) bridges.set(key(to), { from, people });
  };
  for (const link of knowledge.links) {
    keep(link.source, link.target, link.people);
    keep(link.target, link.source, link.people);
  }
  return bridges;
}

function profileText(profile: MyProfile): string {
  return [profile.headline ?? "", ...profile.roles.map((role) => role.title)].join(" ").toLowerCase();
}

const score = (candidate: Candidate) => candidate.peopleHere + (candidate.bridge?.people ?? 0) * BRIDGE_WEIGHT + (candidate.mentioned ? MENTION_BONUS : 0);

// The skills and interests people at the event have that the person doesn't yet, closest to their graph first:
// linked to something they have, or named in their headline or job titles. Only names and counts, never who.
export function findCandidates(profile: MyProfile, knowledge: EventKnowledge, dismissed: Set<string>): Candidate[] {
  const mine = new Set([...profile.skills, ...profile.interests].map(key));
  const bridges = bridgesFrom(knowledge, mine);
  const text = profileText(profile);
  const toCandidate = (kind: Candidate["kind"]) => (word: CloudWord): Candidate => ({
    name: word.text,
    kind,
    peopleHere: word.weight,
    bridge: bridges.get(key(word.text)) ?? null,
    mentioned: text.includes(key(word.text)),
  });

  const best = new Map<string, Candidate>();
  for (const candidate of [...knowledge.interests.map(toCandidate("interest")), ...knowledge.skills.map(toCandidate("skill"))]) {
    const id = key(candidate.name);
    if (!id || candidate.peopleHere === 0 || mine.has(id) || dismissed.has(id)) continue;
    const current = best.get(id);
    if (!current || score(candidate) > score(current)) best.set(id, candidate);
  }
  return [...best.values()].sort((a, b) => score(b) - score(a)).slice(0, MAX_CANDIDATES);
}

// The reason shown when the on-device model can't write one: only facts from the counts.
export function plainReason(candidate: Candidate): string {
  const people = candidate.peopleHere === 1 ? "1 person here has" : `${candidate.peopleHere} people here have`;
  if (candidate.bridge) return `${candidate.bridge.people} people here have both ${candidate.bridge.from} and ${candidate.name}.`;
  if (candidate.mentioned) return `Your profile already mentions it, and ${people} it too.`;
  return `${people} it.`;
}
