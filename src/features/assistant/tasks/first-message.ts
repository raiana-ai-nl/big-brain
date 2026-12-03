import { schema } from "../model/on-device-model";
import { ASSISTANT_LIMITS } from "../policy/assistant-policy";
import { checkShortMessage } from "../policy/output-checks";
import { UNTRUSTED_TEXT_RULE, untrustedText } from "../policy/untrusted-text";
import { readMyGraph } from "../tools";

import type { AssistantTask } from "./assistant-task";

export type FirstMessageInput = {
  name: string | null;
  headline: string | null;
  shared: string[];
  eventName: string | null;
};

const answer = schema.object({
  message: schema.string({ description: "The opening chat message, at most two short sentences." }),
});

const NAME_CHARS = 60;
const HEADLINE_CHARS = 160;
const SHARED_CHARS = 300;
const EVENT_CHARS = 80;

// Suggests a first chat message to someone you both said yes to, from what you share and, if useful, your own graph.
export const firstMessageTask: AssistantTask<FirstMessageInput, typeof answer> = {
  id: "first-message",
  instructions: [
    "You help someone at a professional event write the first chat message to a person they matched with.",
    "Write as the user, in the first person, friendly and specific, in at most two short sentences.",
    "Mention something they share and suggest meeting at the event. No emojis, no hashtags, no links, no contact details.",
    "If it helps, use readMyGraph to read the user's own background, and mention at most one thing from it. Never invent facts about either person.",
    UNTRUSTED_TEXT_RULE,
  ].join(" "),
  prompt: (input) =>
    [
      untrustedText("their name", input.name, NAME_CHARS),
      untrustedText("their headline", input.headline, HEADLINE_CHARS),
      untrustedText("what you share", input.shared.join(", "), SHARED_CHARS),
      untrustedText("event", input.eventName, EVENT_CHARS),
      "Write the first message.",
    ]
      .filter(Boolean)
      .join("\n"),
  schema: answer,
  tools: [readMyGraph],
  maximumToolCalls: 2,
  check: ({ message }) => checkShortMessage(message, ASSISTANT_LIMITS.maxSuggestionChars),
};
