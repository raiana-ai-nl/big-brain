import { useCallback, useEffect, useRef, useState } from "react";

import { checkAssistant, profileSuggestionsTask, useAssistantTask, type ProfileSuggestionsInput } from "@/features/assistant";
import { markGraphChanged } from "@/features/braive/pending-sync";
import { saveListChange } from "@/features/profile/profile-changes";
import { loadMyProfile, type MyProfile } from "@/linkedin/my-profile";
import { nameKey } from "@/linkedin/profile-graph";

import { findCandidates, plainReason, type Candidate } from "./candidates";
import { dismissSuggestion, dismissedSuggestions } from "./dismissed";
import { loadEventKnowledge } from "./event-knowledge";

export type Suggestion = Candidate & { why: string };

export type SuggestionPhase = "graph" | "event" | "picking" | "ready" | "no-graph" | "offline";

// How much the event's Braive knows: distinct skills and interests, and how many people joined.
export type EventSize = { topics: number; people: number | null };

type SuggestionsState = {
  phase: SuggestionPhase;
  profile: MyProfile | null;
  eventSize: EventSize | null;
  suggestions: Suggestion[];
  fetchedAt: string | null;
  byAssistant: boolean;
};

type RunTask = (input: ProfileSuggestionsInput) => Promise<{ picks: { name: string; why: string }[] } | null>;

const MAX_SUGGESTIONS = 3;
const START: SuggestionsState = { phase: "graph", profile: null, eventSize: null, suggestions: [], fetchedAt: null, byAssistant: false };

const key = (name: string) => nameKey(name) ?? "";

function withPlainReasons(candidates: Candidate[]): Suggestion[] {
  return candidates.slice(0, MAX_SUGGESTIONS).map((candidate) => ({ ...candidate, why: plainReason(candidate) }));
}

// Keeps only the model's picks that are real candidates (never a name it made up), each once, in its order.
function fromPicks(picks: { name: string; why: string }[], candidates: Candidate[]): Suggestion[] {
  const byKey = new Map(candidates.map((candidate) => [key(candidate.name), candidate]));
  const seen = new Set<string>();
  return picks.flatMap(({ name, why }) => {
    const candidate = byKey.get(key(name));
    if (!candidate || seen.has(key(name))) return [];
    seen.add(key(name));
    return [{ ...candidate, why: why.trim() }];
  });
}

function taskInput(profile: MyProfile, candidates: Candidate[]): ProfileSuggestionsInput {
  return {
    headline: profile.headline,
    work: profile.roles.map((role) => (role.company ? `${role.title} at ${role.company}` : role.title)),
    skills: profile.skills,
    interests: profile.interests,
    candidates: candidates.map(({ name, kind, peopleHere, bridge }) => ({ name, kind, peopleHere, bridge })),
  };
}

async function pick(profile: MyProfile, candidates: Candidate[], canRun: boolean, run: RunTask): Promise<{ suggestions: Suggestion[]; byAssistant: boolean }> {
  const plain = { suggestions: withPlainReasons(candidates), byAssistant: false };
  if (!canRun || candidates.length === 0) return plain;
  const answer = await run(taskInput(profile, candidates));
  const picked = answer ? fromPicks(answer.picks, candidates).slice(0, MAX_SUGGESTIONS) : [];
  return picked.length > 0 ? { suggestions: picked, byAssistant: true } : plain;
}

// Suggests skills and interests to add, from what people at the event have. The app reads the person's graph and
// fetches the event's counts; the on-device model, when this phone has one, ranks them and says why. Adding one is the
// person's tap, saved on the phone only, until they sync.
export function useProfileSuggestions() {
  const assistant = useAssistantTask(profileSuggestionsTask);
  const [state, setState] = useState<SuggestionsState>(START);
  const run = useRef<RunTask>(assistant.run);

  useEffect(() => {
    run.current = assistant.run;
  }, [assistant.run]);

  useEffect(() => {
    let active = true;
    const update = (next: Partial<SuggestionsState>) => active && setState((current) => ({ ...current, ...next }));
    (async () => {
      const profile = await loadMyProfile().catch(() => null);
      if (!profile) return update({ phase: "no-graph" });
      update({ phase: "event", profile });
      const knowledge = await loadEventKnowledge();
      if (!knowledge) return update({ phase: "offline" });
      const eventSize = { topics: knowledge.interests.length + knowledge.skills.length, people: knowledge.people };
      update({ phase: "picking", fetchedAt: knowledge.fetchedAt, eventSize });
      const candidates = findCandidates(profile, knowledge, dismissedSuggestions());
      const { ready } = await checkAssistant();
      const picked = await pick(profile, candidates, ready, (input) => run.current(input));
      update({ phase: "ready", ...picked });
    })();
    return () => {
      active = false;
    };
  }, []);

  const add = useCallback(
    async (suggestion: Suggestion) => {
      const profile = state.profile;
      if (!profile) return;
      const list = suggestion.kind === "skill" ? "skills" : "interests";
      const items = [...profile[list], suggestion.name];
      await saveListChange(profile, list, items);
      markGraphChanged();
      setState((current) => ({ ...current, profile: current.profile && { ...current.profile, [list]: items } }));
    },
    [state.profile],
  );

  const dismiss = useCallback((suggestion: Suggestion) => dismissSuggestion(suggestion.name), []);

  return { ...state, add, dismiss };
}
