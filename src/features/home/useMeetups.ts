import { useCallback, useEffect, useState } from "react";

import { bigBrain } from "@/lib/big-brain-api";

import { onMatchesChanged } from "./match-updates";

// A meetup invite as the server sends it: times are UTC, to be shown in the venue's `timezone`.
export type Meetup = {
  id: string;
  skill: string | null;
  /** Set instead of `skill` when the table shares an interest. Older servers do not send it. */
  interest?: string | null;
  room: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  /** How many were invited: everyone the server placed at the table, you included. */
  people: number;
  /** False for a table set up for other people, from GET /meetups/all. */
  recommended?: boolean;
  /** Your own answer, and how many said they go, said they don't, and have not answered. Older servers send none of these. */
  myDecision?: "PENDING" | "GOING" | "NOT_GOING";
  going?: number;
  notGoing?: number;
  pending?: number;
  /** Written by the server's agent, a little after the table forms: what the table will talk about, talking points,
   *  and things its people can share with each other. Nobody is named. Missing or empty until then, and on older servers. */
  description?: string | null;
  topics?: string[];
  shares?: string[];
  /** Similar skills and interests this table also covers, e.g. "Cypher" at a Neo4j table. */
  coveredTopics?: string[];
};

const POLL_MS = 20000;

type MeetupFeed = { meetups: Meetup[]; loading: boolean; failed: boolean; refresh: () => Promise<void> };

// Meetups from one of the server's two lists, with loading state and a refresh. Reloads on every push, and every 20 s.
function useFeed(path: string): MeetupFeed {
  const [meetups, setMeetups] = useState<Meetup[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    () =>
      bigBrain<{ meetups: Meetup[] }>("GET", path)
        .then(({ meetups: loaded }) => {
          setMeetups(loaded ?? []);
          setFailed(false);
        })
        .catch(() => setFailed(true))
        .finally(() => setLoading(false)),
    [path],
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

// The tables recommended to the signed-in person: the ones Big Brain placed them at.
export const useMeetupFeed = () => useFeed("/meetups");

// Every other table that is happening: set up for other people, but open to join. Empty on servers without the list.
export function useOtherMeetups(): Meetup[] {
  const { meetups } = useFeed("/meetups/all");
  return meetups.filter((meetup) => meetup.recommended === false);
}

// The signed-in person's meetup invites. Empty until Big Brain placed them in a group, and on servers without meetups.
export function useMeetups(): Meetup[] {
  return useMeetupFeed().meetups;
}
