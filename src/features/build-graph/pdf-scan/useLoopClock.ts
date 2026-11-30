import { useEffect } from "react";
import { cancelAnimation, Easing, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";

const MILLISECONDS = 1000;
const FOREVER = -1;

export function useLoopClock(loopSeconds: number): SharedValue<number> {
  const time = useSharedValue(0);

  useEffect(() => {
    time.set(0);
    time.set(withRepeat(withTiming(loopSeconds, { duration: loopSeconds * MILLISECONDS, easing: Easing.linear }), FOREVER, false));
    return () => cancelAnimation(time);
  }, [loopSeconds, time]);

  return time;
}
