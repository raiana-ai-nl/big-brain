import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { exampleStatus } from "./event-examples";
import { fetchEventStatus, type EventStatus, type StatusCounters } from "./event-status";

const POLL_MS = 10_000;

type StatusFeed = {
  status: EventStatus | null;
  // The counters one update earlier, for the "+1" next to each number.
  previous: StatusCounters | null;
  // When this phone last got an answer.
  updatedAt: number | null;
  examples: boolean;
};

// The live event board, refreshed every 10 s while the screen is open, as Maarten's status page does.
// In a development build that can't reach Big Brain it shows a growing example board instead.
export function useEventStatus(): StatusFeed {
  const [feed, setFeed] = useState<StatusFeed>({ status: null, previous: null, updatedAt: null, examples: false });
  const exampleStep = useRef(0);

  const take = useCallback((status: EventStatus, examples: boolean) => {
    setFeed((current) => ({ status, previous: current.status?.counters ?? null, updatedAt: Date.now(), examples }));
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = () =>
        fetchEventStatus()
          .then((status) => active && take(status, false))
          .catch(() => {
            if (!active || !__DEV__) return;
            take(exampleStatus(exampleStep.current), true);
            exampleStep.current += 1;
          });
      void load();
      const timer = setInterval(load, POLL_MS);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, [take]),
  );

  return feed;
}
