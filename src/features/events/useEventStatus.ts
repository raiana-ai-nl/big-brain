import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { exampleStatus } from "./event-examples";
import { fetchEventInsights, fetchEventStatus, withInsights, type EventStatus, type StatusCounters } from "./event-status";

const POLL_MS = 10_000;

type StatusFeed = {
  status: EventStatus | null;
  // The counters one update earlier, for the "+1" next to each number.
  previous: StatusCounters | null;
  // When this phone last got an answer.
  updatedAt: number | null;
  examples: boolean;
  // True when the matches number is this person's own (signed in and joined), not the whole event's.
  own: boolean;
};

// The live event board, refreshed every 10 s while the screen is open, as Maarten's status page does.
// In a development build that can't reach Big Brain it shows a growing example board instead.
export function useEventStatus(): StatusFeed {
  const [feed, setFeed] = useState<StatusFeed>({ status: null, previous: null, updatedAt: null, examples: false, own: false });
  const exampleStep = useRef(0);

  const take = useCallback((status: EventStatus, examples: boolean, own = false) => {
    // No "+n" across a switch between the event's matches and one's own.
    setFeed((current) => ({ status, previous: current.own === own ? (current.status?.counters ?? null) : null, updatedAt: Date.now(), examples, own }));
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = () =>
        // Insights need a joined member; anyone else keeps the open board.
        Promise.all([fetchEventStatus(), fetchEventInsights().catch(() => null)])
          .then(([status, insights]) => active && take(withInsights(status, insights), false, insights !== null))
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
