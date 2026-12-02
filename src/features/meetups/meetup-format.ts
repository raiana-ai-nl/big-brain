import { inVenueTime } from "@/features/home/venue-time";
import type { Meetup } from "@/features/home/useMeetups";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CLOCK: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

export const tableName = (meetup: Meetup) => `${meetup.skill ?? "Shared skill"} table`;

export const clockAt = (meetup: Meetup, iso: string) => inVenueTime(iso, meetup.timezone, CLOCK);

export const slot = (meetup: Meetup) => `${clockAt(meetup, meetup.startsAt)} – ${clockAt(meetup, meetup.endsAt)}`;

export const dayOf = (meetup: Meetup) => inVenueTime(meetup.startsAt, meetup.timezone, { weekday: "short", day: "numeric", month: "short" });

// Until the server counts yeses, everyone it placed at the table is expected to go.
export const goingCount = (meetup: Meetup) => meetup.going ?? meetup.people;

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
