import { useState } from "react";
import { useAnimatedReaction, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import type { Intake } from "./intake-data";
import { activeMatch, MATCH } from "./intake-renderer";

const NO_TOAST = -1;

export function useToastMatch(time: SharedValue<number>, intake: Intake): number {
  const [toast, setToast] = useState(NO_TOAST);
  useAnimatedReaction(
    () => {
      const active = activeMatch(time.value, intake.matches.length);
      if (!active) return NO_TOAST;
      return active.phase > MATCH.toastIn && active.phase < MATCH.duration - MATCH.toastOut ? active.index : NO_TOAST;
    },
    (next, previous) => {
      if (next !== previous) scheduleOnRN(setToast, next);
    },
  );
  return toast;
}
