import { useCallback, useEffect, useState } from "react";

import { isBigBrainReachable } from "@/lib/big-brain-api";

export type BigBrainStatus = "checking" | "online" | "offline";

const POLL_MS = 10000;
const CHECK_TIMEOUT_MS = 3000;

// Whether the event's Big Brain can be reached from this phone, checked now and every few seconds.
export function useBigBrainStatus(): { status: BigBrainStatus; checkNow: () => Promise<boolean> } {
  const [status, setStatus] = useState<BigBrainStatus>("checking");

  const checkNow = useCallback(async () => {
    const reachable = await isBigBrainReachable(CHECK_TIMEOUT_MS);
    setStatus(reachable ? "online" : "offline");
    return reachable;
  }, []);

  useEffect(() => {
    let active = true;
    const check = () => isBigBrainReachable(CHECK_TIMEOUT_MS).then((reachable) => active && setStatus(reachable ? "online" : "offline"));
    check();
    const timer = setInterval(check, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return { status, checkNow };
}
