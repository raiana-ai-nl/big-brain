import type { Match } from "@/features/home/useMatches";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NEW_FOR = HOUR;
const NO_FIT = "—";
const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

// The fit percentage as text. An older server does not send it, and the slot then shows a dash.
export function fitText(match: Match): string {
  return typeof match.fit === "number" ? String(Math.round(match.fit)) : NO_FIT;
}

export function hasFit(match: Match): boolean {
  return typeof match.fit === "number";
}

export function isNew(match: Match, now = Date.now()): boolean {
  return now - new Date(match.createdAt).getTime() < NEW_FOR;
}

export function ago(iso: string, now = Date.now()): string {
  const elapsed = now - new Date(iso).getTime();
  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min ago`;
  if (elapsed < 24 * HOUR) return `${Math.floor(elapsed / HOUR)} h ago`;
  return DAY.format(new Date(iso));
}

// When the match was made and, if known, at which event: "5 min ago · Raiana Summit".
export function whenAndWhere(match: Match): string {
  return match.event ? `${ago(match.createdAt)} · ${match.event.name}` : ago(match.createdAt);
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// "today", "yesterday" or the date, for grouping the feed.
export function dayLabel(iso: string, now = new Date()): string {
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / (24 * HOUR));
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return DAY.format(new Date(iso)).toLowerCase();
}

export function groupByDay(matches: Match[]): { label: string; matches: Match[] }[] {
  const groups: { label: string; matches: Match[] }[] = [];
  matches.forEach((match) => {
    const label = dayLabel(match.createdAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.matches.push(match);
    else groups.push({ label, matches: [match] });
  });
  return groups;
}

export function sharedCount(match: Match): number {
  return match.sharedSkills.length + match.sharedInterests.length + match.sharedLanguages.length + education(match).length + similar(match).length + companies(match).length;
}

// Things that are close but not the same, as "yours ~ theirs".
export function similar(match: Match): string[] {
  return (match.similarTopics ?? []).map(([mine, theirs]) => `${mine} ~ ${theirs}`);
}

const COMPANY_FIT = { similar: "Work in the same field", services: "Could use each other's services" };

// How the two companies belong together, in words.
export function companies(match: Match): string[] {
  return (match.companyFit ?? []).map((fit) => COMPANY_FIT[fit]);
}

// What two people share in education: fields of study, and schools by name once both accepted (before that only that there is one).
export function education(match: Match): string[] {
  const schools = match.sharedSchools?.length ? match.sharedSchools : (match.sharedSchoolCount ?? 0) > 0 ? ["Same school"] : [];
  return [...(match.sharedFields ?? []), ...schools];
}

export function topShared(match: Match): string | undefined {
  return match.sharedSkills[0] ?? match.sharedInterests[0] ?? similar(match)[0] ?? education(match)[0] ?? match.sharedLanguages[0];
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
