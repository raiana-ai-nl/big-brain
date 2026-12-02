// A UTC time on the venue's own clock. Falls back to the phone's timezone if the name is unknown.
export function inVenueTime(iso: string, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  try {
    return new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-GB", options).format(date);
  }
}

// "Table 20 · Sat 5 Dec, 10:00" for a place with a start time.
export function whereAndWhen(place: string, startsAt: string, timeZone: string): string {
  const day = inVenueTime(startsAt, timeZone, { weekday: "short", day: "numeric", month: "short" });
  const clock = inVenueTime(startsAt, timeZone, { hour: "2-digit", minute: "2-digit" });
  return `${place} · ${day}, ${clock}`;
}
