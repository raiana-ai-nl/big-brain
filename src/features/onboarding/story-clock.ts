import { useEffect } from "react";
import {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

export type EasingFn = (t: number) => number;

const EASE_OUT = Easing.out(Easing.cubic);

export const ease = {
  out: EASE_OUT,
  smooth: Easing.bezierFn(0.2, 0.8, 0.2, 1),
  pop: Easing.out(Easing.back(1.6)),
  absorb: Easing.bezierFn(0.55, 0, 0.25, 1),
  linear: Easing.linear,
};

const MILLISECONDS = 1000;

export function useStoryClock(durationSeconds: number, onComplete: () => void): SharedValue<number> {
  const time = useSharedValue(0);

  useEffect(() => {
    time.set(0);
    time.set(
      withTiming(durationSeconds, { duration: durationSeconds * MILLISECONDS, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onComplete);
      }),
    );
    return () => cancelAnimation(time);
  }, [durationSeconds, onComplete, time]);

  return time;
}

export function cue(time: number, start: number, duration: number, easing?: EasingFn): number {
  "worklet";
  const raw = Math.min(1, Math.max(0, (time - start) / duration));
  return (easing ?? EASE_OUT)(raw);
}

export function useFadeSlide(time: SharedValue<number>, start: number, duration = 0.5, distance = 8) {
  return useAnimatedStyle(() => {
    const progress = cue(time.value, start, duration);
    return { opacity: progress, transform: [{ translateY: distance * (1 - progress) }] };
  });
}
