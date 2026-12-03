import { schema } from "../model/on-device-model";
import { checkShortMessage } from "../policy/output-checks";
import { UNTRUSTED_TEXT_RULE, untrustedText } from "../policy/untrusted-text";

import type { AssistantTask } from "./assistant-task";

export type SuggestionCandidate = {
  name: string;
  kind: "skill" | "interest";
  peopleHere: number;
  bridge: { from: string; people: number } | null;
};

export type ProfileSuggestionsInput = {
  headline: string | null;
  work: string[];
  skills: string[];
  interests: string[];
  candidates: SuggestionCandidate[];
};

const MAX_PICKS = 3;
const MAX_WHY_CHARS = 160;
const HEADLINE_CHARS = 200;
const LIST_CHARS = 400;
const CANDIDATES_CHARS = 1_200;

const answer = schema.object({
  picks: schema.array(
    schema.object({
      name: schema.string({ description: "The candidate's name, exactly as written in the list." }),
      why: schema.string({ description: "One short sentence, at most 20 words, on why it fits this person." }),
    }),
    { maxItems: MAX_PICKS, description: "The best candidates for this person, best first." },
  ),
});

function describe(candidate: SuggestionCandidate): string {
  const bridge = candidate.bridge ? `, linked to ${candidate.bridge.from} (${candidate.bridge.people} people have both)` : "";
  return `${candidate.name} (${candidate.kind}, ${candidate.peopleHere} people here${bridge})`;
}

// Picks which skills and interests from the event fit the person best, with a short reason each.
// It only ranks and explains: the candidates come from code, and adding one is the person's tap.
export const profileSuggestionsTask: AssistantTask<ProfileSuggestionsInput, typeof answer> = {
  id: "profile-suggestions",
  instructions: [
    "You help someone at a professional event get more matches by suggesting skills and interests to add to their profile.",
    `From the candidate list, pick up to ${MAX_PICKS} that are closest to what the person already does or likes. Prefer candidates linked to something they have.`,
    "For each pick, write one short sentence in the second person saying why it fits, using only the facts given. Never invent facts about the person.",
    "Use each candidate's name exactly as written. No emojis, no links.",
    UNTRUSTED_TEXT_RULE,
  ].join(" "),
  prompt: (input) =>
    [
      untrustedText("their headline", input.headline, HEADLINE_CHARS),
      untrustedText("their work", input.work.join("; "), LIST_CHARS),
      untrustedText("their skills", input.skills.join(", "), LIST_CHARS),
      untrustedText("their interests", input.interests.join(", "), LIST_CHARS),
      untrustedText("candidates from the event", input.candidates.map(describe).join("; "), CANDIDATES_CHARS),
      "Pick the best candidates for this person.",
    ]
      .filter(Boolean)
      .join("\n"),
  schema: answer,
  check: ({ picks }) => picks.map(({ why }) => checkShortMessage(why, MAX_WHY_CHARS)).find((problem) => problem !== null) ?? null,
};
