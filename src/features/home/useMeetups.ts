import { useEffect, useState } from "react";

import { bigBrain } from "@/lib/big-brain-api";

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
};

const POLL_MS = 20000;

// The signed-in person's meetup invites. Empty until Big Brain placed them in a group, and on servers without meetups.
export function useMeetups(): Meetup[] {
  const [meetups, setMeetups] = useState<Meetup[]>([]);

  useEffect(() => {
    let active = true;
    const load = () =>
      bigBrain<{ meetups: Meetup[] }>("GET", "/meetups")
        .then(({ meetups: loaded }) => active && setMeetups(loaded ?? []))
        .catch(() => {});
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return meetups;
}
