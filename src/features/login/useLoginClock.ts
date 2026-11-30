import { useFrameCallback, useSharedValue, type SharedValue } from "react-native-reanimated";

const MILLISECONDS = 1000;

export function useLoginClock(startSeconds: number): SharedValue<number> {
  const time = useSharedValue(startSeconds);
  useFrameCallback((frame) => {
    time.set(time.get() + (frame.timeSincePreviousFrame ?? 0) / MILLISECONDS);
  });
  return time;
}
