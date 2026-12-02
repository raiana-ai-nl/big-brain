import { useCallback, useEffect, useState } from "react";
import { cancelAnimation, Easing, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { END, HOLD_AT } from "./join-timeline";

const MILLISECONDS = 1000;
const LINEAR = { easing: Easing.linear };

type JoinClock = { time: SharedValue<number>; held: boolean; anonStarted: boolean; finished: boolean };

// Plays up to HOLD_AT straight away, waits there until `ready`, then plays to END.
export function useJoinClock(ready: boolean, anonAt: number): JoinClock {
  const time = useSharedValue(0);
  const [held, setHeld] = useState(false);
  const [anonStarted, setAnonStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const markHeld = useCallback(() => setHeld(true), []);
  const markFinished = useCallback(() => setFinished(true), []);

  useEffect(() => {
    time.set(withTiming(HOLD_AT, { ...LINEAR, duration: HOLD_AT * MILLISECONDS }, (done) => done && scheduleOnRN(markHeld)));
    const anonTimer = setTimeout(() => setAnonStarted(true), anonAt * MILLISECONDS);
    return () => {
      clearTimeout(anonTimer);
      cancelAnimation(time);
    };
  }, [time, anonAt, markHeld]);

  useEffect(() => {
    if (!held || !ready) return;
    time.set(withTiming(END, { ...LINEAR, duration: (END - HOLD_AT) * MILLISECONDS }, (done) => done && scheduleOnRN(markFinished)));
  }, [held, ready, time, markFinished]);

  return { time, held, anonStarted, finished };
}
