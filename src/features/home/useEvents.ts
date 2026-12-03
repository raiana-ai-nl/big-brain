import { useEffect, useState } from "react";

import type { BigBrainStatus } from "@/features/join/useBigBrainStatus";
import { bigBrain } from "@/lib/big-brain-api";

import { EVENTS, type BigBrainEvent, type EventCover } from "./events";

// An event as Big Brain sends it, from its `events` table.
type ServerEvent = { id: string; name: string; city: string; venue: string; startsAt: string; cover: string; people: number; current: boolean };

const COVERS: EventCover[] = ["stage", "hall"];

function fromServer(event: ServerEvent): BigBrainEvent {
  const cover = COVERS.find((c) => c === event.cover) ?? "stage";
  return { id: event.id, name: event.name, city: event.city, venue: event.venue, startsAt: event.startsAt, people: event.people, cover, live: event.current };
}

// The events for the cards, from Big Brain. Until it answers (the phone may not be on the event's
// network yet) the built-in list is shown; it loads again each time Big Brain comes within reach.
export function useEvents(status: BigBrainStatus): BigBrainEvent[] {
  const [events, setEvents] = useState<BigBrainEvent[]>(EVENTS);

  useEffect(() => {
    if (status !== "online") return;
    let active = true;
    bigBrain<{ events: ServerEvent[] }>("GET", "/events")
      .then(({ events: loaded }) => active && Array.isArray(loaded) && loaded.length > 0 && setEvents(loaded.map(fromServer)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [status]);

  return events;
}

// The event that is on now, or the first one when none is marked.
export const currentEvent = (events: BigBrainEvent[]): BigBrainEvent | undefined => events.find((e) => e.live) ?? events[0];
