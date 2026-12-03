import { inVenueTime } from "@/features/home/venue-time";
import type { Meetup } from "@/features/home/useMeetups";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CLOCK: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

// What the people at a table share: a skill, or an interest when the server grouped them on one.
export function sharedOf(meetup: Meetup): { name: string | null; kind: "skill" | "interest" } {
  return meetup.interest ? { name: meetup.interest, kind: "interest" } : { name: meetup.skill, kind: "skill" };
}

export const tableName = (meetup: Meetup) => `${sharedOf(meetup).name ?? "Shared skill"} table`;

export const clockAt = (meetup: Meetup, iso: string) => inVenueTime(iso, meetup.timezone, CLOCK);

export const slot = (meetup: Meetup) => `${clockAt(meetup, meetup.startsAt)} – ${clockAt(meetup, meetup.endsAt)}`;

export const dayOf = (meetup: Meetup) => inVenueTime(meetup.startsAt, meetup.timezone, { weekday: "short", day: "numeric", month: "short" });

// How many said they will go. A server without the yes/no step sends no count: everyone placed is then expected.
export const goingCount = (meetup: Meetup) => meetup.going ?? meetup.people;

// "6 invited · 2 going · 3 pending", or only the going count from a server without the yes/no step.
export function answers(meetup: Meetup): string {
  if (meetup.pending === undefined) return `${goingCount(meetup)} going`;
  return `${meetup.people} invited · ${goingCount(meetup)} going · ${meetup.pending} pending`;
}

export const hasEnded = (meetup: Meetup, now = Date.now()) => new Date(meetup.endsAt).getTime() < now;

// "in 25 min", "in 2 h", "now" or "ended".
export function startsIn(meetup: Meetup, now = Date.now()): string {
  const until = new Date(meetup.startsAt).getTime() - now;
  if (hasEnded(meetup, now)) return "ended";
  if (until <= 0) return "now";
  if (until < HOUR) return `in ${Math.ceil(until / MINUTE)} min`;
  if (until < 24 * HOUR) return `in ${Math.round(until / HOUR)} h`;
  return dayOf(meetup);
}
