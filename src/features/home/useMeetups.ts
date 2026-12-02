import { useCallback, useEffect, useState } from "react";

import { bigBrain } from "@/lib/big-brain-api";

import { onMatchesChanged } from "./match-updates";

// A meetup invite as the server sends it: times are UTC, to be shown in the venue's `timezone`.
export type Meetup = {
  id: string;
  skill: string | null;
  room: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  people: number;
  /** How many said they will go. Not sent by the server yet: there is no yes/no step, so everyone placed counts. */
  going?: number;
  /** What the table will talk about beyond the shared skill. Not sent by the server yet. */
  topics?: string[];
};

const POLL_MS = 20000;

type MeetupFeed = { meetups: Meetup[]; loading: boolean; failed: boolean; refresh: () => Promise<void> };

// The signed-in person's meetup invites, with loading state and a refresh. Reloads on every push, and every 20 s.
export function useMeetupFeed(): MeetupFeed {
  const [meetups, setMeetups] = useState<Meetup[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    () =>
      bigBrain<{ meetups: Meetup[] }>("GET", "/meetups")
        .then(({ meetups: loaded }) => {
          setMeetups(loaded ?? []);
          setFailed(false);
        })
        .catch(() => setFailed(true))
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    void load();
    const timer = setInterval(load, POLL_MS);
    const stopPushes = onMatchesChanged(() => void load());
    return () => {
      clearInterval(timer);
      stopPushes();
    };
  }, [load]);

  return { meetups, loading, failed, refresh: load };
}

// The signed-in person's meetup invites. Empty until Big Brain placed them in a group, and on servers without meetups.
export function useMeetups(): Meetup[] {
  return useMeetupFeed().meetups;
}
