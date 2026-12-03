import { useEffect } from "react";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { palette } from "@/features/onboarding/theme";

const TURN_MS = 900;
const FOREVER = -1;

// A thin ring with a gap that turns, for a step that is running.
export function RingSpinner({ size = 24 }: { size?: number }) {
  const turn = useSharedValue(0);

  useEffect(() => {
    turn.set(withRepeat(withTiming(360, { duration: TURN_MS, easing: Easing.linear }), FOREVER, false));
    return () => cancelAnimation(turn);
  }, [turn]);

  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  return (
    <Animated.View
      style={[{ width: size, height: size, borderRadius: size / 2, borderWidth: 2.5, borderColor: palette.interest, borderTopColor: "transparent" }, spin]}
    />
  );
}
