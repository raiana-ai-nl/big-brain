import { schema } from "../model/on-device-model";
import { ASSISTANT_LIMITS } from "../policy/assistant-policy";
import { checkPost } from "../policy/output-checks";
import { UNTRUSTED_TEXT_RULE, untrustedText } from "../policy/untrusted-text";
import { readMeetingNotes, readMyGraph } from "../tools";
import type { EventFacts } from "../tools/read-event";

import type { AssistantTask } from "./assistant-task";

// A match both people said yes to, and a table the person sat at or will: what the app already shows on its screens.
export type RecapMatch = { name: string | null; shared: string[]; why: string | null };
export type RecapTable = { name: string; about: string | null };

export type EventRecapInput = EventFacts & { eventName: string | null; matches: RecapMatch[]; tables: RecapTable[] };

const answer = schema.object({
  post: schema.string({ description: "The LinkedIn post, in the user's own voice, 80 to 160 words." }),
});

const EVENT_CHARS = 80;
const PEOPLE_CHARS = 700;
const MEETINGS_CHARS = 800;
const MATCHES_CHARS = 900;
const TABLES_CHARS = 500;
const MAX_MATCHES = 6;
const MAX_TABLES = 3;

const MAX_HASHTAGS = 8;
const MAX_TAG_CHARS = 30;
// Too broad to say anything about this event, or not a subject at all.
const NOT_A_TAG = new Set(["ai", "it", "tech", "technology", "business", "networking", "work", "management", "other"]);

// "knowledge graphs" becomes "#KnowledgeGraphs"; "Retrieval-Augmented Generation (RAG)" becomes "#RAG".
function hashtag(text: string): string | null {
  const short = /\(([A-Za-z0-9]{2,10})\)/.exec(text)?.[1];
  const words = (short ?? text).normalize("NFKD").replace(/[^A-Za-z0-9 ]+/g, " ").split(" ").filter(Boolean);
  const tag = words.map((word) => (word === word.toUpperCase() ? word : word.charAt(0).toUpperCase() + word.slice(1))).join("");
  if (tag.length < 2 || tag.length > MAX_TAG_CHARS || /^\d+$/.test(tag) || NOT_A_TAG.has(tag.toLowerCase())) return null;
  return `#${tag}`;
}

// The hashtags for the post, chosen by code rather than by the model so they are always real subjects of this event:
// the event itself first, then the subjects that came up most across the person's tables, matches and meetings,
// and after those the person's own skills and interests, so the post is also found by people in their field.
export function recapHashtags(input: EventRecapInput): string[] {
  const count = new Map<string, number>();
  const add = (subject: string, weight: number) => {
    const tag = hashtag(subject);
    if (tag) count.set(tag, (count.get(tag) ?? 0) + weight);
  };
  // A table is a whole session on its subject, so it counts for more than one shared topic.
  for (const table of input.tables) add(table.name.replace(/ table$/i, ""), 3);
  for (const meeting of input.meetings) meeting.topics.forEach((topic, i) => add(topic, i === 0 ? 2 : 1));
  // "Mine ~ theirs" lists two names: both are subjects.
  for (const match of input.matches) for (const shared of match.shared) for (const name of shared.split(" ~ ")) add(name, 1);
  // Own subjects only fill the places that are left: half a point never beats something that happened at the event.
  for (const subject of input.mine) add(subject, 0.5);
  const subjects = [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag);
  const event = input.eventName ? hashtag(input.eventName) : null;
  const seen = new Set<string>();
  return [...(event ? [event] : []), ...subjects].filter((tag) => !seen.has(tag.toLowerCase()) && seen.add(tag.toLowerCase())).slice(0, MAX_HASHTAGS);
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The people the post can mention, by their full name as the phone knows it.
export const recapPeople = (input: EventRecapInput): string[] => [
  ...new Set([...input.matches.map((match) => match.name), ...input.people.map((person) => person.name)].filter((name): name is string => !!name && name.trim() !== "").map((name) => name.trim())),
];

// Writes the first mention of each person as "@Full Name", the way LinkedIn shows a tag. The model uses first names;
// this puts the full name there, so the person only has to confirm each one in LinkedIn. Returns who was mentioned.
export function withMentions(post: string, input: EventRecapInput): { post: string; mentioned: string[] } {
  const mentioned: string[] = [];
  let text = post;
  for (const name of recapPeople(input)) {
    const first = name.split(/\s+/)[0]!;
    // The full name if the model wrote it, else the first name on its own; never inside another word.
    const found = new RegExp(`(?<![\\p{L}@])(${escaped(name)}|${escaped(first)})(?![\\p{L}])`, "u").exec(text);
    if (!found) continue;
    text = `${text.slice(0, found.index)}@${name}${text.slice(found.index + found[0].length)}`;
    mentioned.push(name);
  }
  return { post: text, mentioned };
}

const SPOKE_WITH = "(?:talk(?:ed|ing)?|spoke|speaking|met|meeting|chat(?:ted|ting)?|connect(?:ed|ing)?|caught up|thank(?:s|ed)?|conversations?|discuss(?:ed|ing)?)";

// Why the post can't be shown, or null when it can: it treats a company, a school or the event as a person
// ("I talked to Raiana"). The model sometimes does this with the user's own employer.
export function recapProblem(post: string, input: EventRecapInput): string | null {
  const people = new Set(recapPeople(input).flatMap((name) => [name.toLowerCase(), name.split(/\s+/)[0]!.toLowerCase()]));
  const notPeople = [...input.organisations, ...(input.eventName ? [input.eventName] : [])].filter((name) => !people.has(name.toLowerCase()));
  for (const name of notPeople) {
    if (new RegExp(`${SPOKE_WITH}\\s+(?:to|with|at length with)?\\s*@?${escaped(name)}(?![\\p{L}])`, "iu").test(post)) return `The post treated "${name}" as a person.`;
  }
  return null;
}

// The post as the person copies it: the model's text without any hashtags of its own, then ours on a last line.
export function withHashtags(post: string, input: EventRecapInput): string {
  const body = post
    .replace(/(^|\s)#[\p{L}\p{N}_]+/gu, "$1")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
  const tags = recapHashtags(input);
  return tags.length > 0 ? `${body}\n\n${tags.join(" ")}` : body;
}

// True when there is anything to write about; the screen asks before it starts the model.
export const hasEventToRecap = (input: Omit<EventRecapInput, "eventName">) =>
  input.people.length > 0 || input.meetings.length > 0 || input.matches.length > 0 || input.tables.length > 0;

// Writes a LinkedIn post about the event for the user to copy: who they met and what they learned.
// The facts come from the graph and meetings on this phone, and from the matches and tables the app already shows;
// the user reads, edits and posts it themselves.
export const eventRecapTask: AssistantTask<EventRecapInput, typeof answer> = {
  id: "event-recap",
  instructions: [
    "You help someone write a LinkedIn post after a professional event, about the people they met and what they learned.",
    "Write as the user, in the first person, warm and concrete, 80 to 160 words, in short paragraphs.",
    "Use only the facts you are given or read with the tools. Never invent a person, a conversation or a lesson.",
    "The only people are the ones listed under \"people I met\" and \"people I matched with\". A company, a school, a product or the event is never a person: never write that you talked to, met or thanked one.",
    "If no people are listed, name nobody: write about the tables, the subjects and what you learned.",
    "Mention people by first name only, and at most four of them. Say what you talked about or learned, not private details.",
    "Before you write, call readMyGraph with \"work\" so you can relate what happened to the user's own work, and once more with \"interests\" if that helps.",
    "When meetings are listed, call readMeetingNotes for the most relevant one to see what was learned there.",
    "Do not write hashtags: they are added afterwards. No links, no email addresses, no phone numbers, no emojis.",
    UNTRUSTED_TEXT_RULE,
  ].join(" "),
  prompt: (input) =>
    [
      untrustedText("event", input.eventName, EVENT_CHARS),
      untrustedText("people I met", input.people.map((person) => (person.headline ? `${person.name} (${person.headline})` : person.name)).join("; "), PEOPLE_CHARS),
      untrustedText(
        "meetings I had",
        input.meetings.map((meeting, i) => `${i + 1}. ${meeting.title}, ${meeting.people} people, about: ${meeting.topics.join(", ")}`).join(" | "),
        MEETINGS_CHARS,
      ),
      untrustedText(
        "people I matched with and why",
        input.matches
          .slice(0, MAX_MATCHES)
          .map((match) => `${match.name ?? "someone"}: ${match.why ?? `we share ${match.shared.join(", ")}`}`)
          .join(" | "),
        MATCHES_CHARS,
      ),
      untrustedText(
        "tables I joined",
        input.tables
          .slice(0, MAX_TABLES)
          .map((table) => (table.about ? `${table.name}: ${table.about}` : table.name))
          .join(" | "),
        TABLES_CHARS,
      ),
      "Write the LinkedIn post.",
    ]
      .filter(Boolean)
      .join("\n"),
  schema: answer,
  tools: [readMeetingNotes, readMyGraph],
  maximumToolCalls: 4,
  check: ({ post }) => checkPost(post, ASSISTANT_LIMITS.maxPostChars),
};
