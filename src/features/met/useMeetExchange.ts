import { useCallback, useEffect, useRef, useState } from "react";

import { nearbyExchange } from "../../../modules/nearby-exchange";
import { startExchange, type ExchangePhase, type Met } from "./exchange";

export type MeetState = {
  // "idle" before anything started; "done" and "failed" end an exchange.
  phase: "idle" | ExchangePhase | "done" | "failed";
  // This phone's own code while it is the one showing it; null when it joined someone else's.
  myCode: string | null;
  met: Met | null;
  error: string | null;
};

const IDLE: MeetState = { phase: "idle", myCode: null, met: null, error: null };
// The other phone already shows its code, so it should be found within seconds.
const JOIN_TIMEOUT_MS = 45_000;

// Meeting someone in person: show a fresh code and wait, or join the code of the other phone.
// Either way the two phones then swap their graphs directly. Stops when the screen goes away.
export function useMeetExchange() {
  const [state, setState] = useState<MeetState>(IDLE);
  const cancel = useRef<(() => void) | null>(null);

  const begin = useCallback((code: string, mine: boolean) => {
    cancel.current?.();
    setState({ ...IDLE, phase: "looking", myCode: mine ? code : null });
    cancel.current = startExchange(code, mine ? null : JOIN_TIMEOUT_MS, {
      onPhase: (phase) => setState((s) => ({ ...s, phase })),
      onDone: (met) => setState((s) => ({ ...s, phase: "done", met })),
      onFailed: (error) => setState((s) => ({ ...s, phase: "failed", error })),
    });
  }, []);

  const show = useCallback(async () => {
    try {
      begin(await nearbyExchange.newCode(), true);
    } catch (error) {
      setState({ ...IDLE, phase: "failed", error: error instanceof Error ? error.message : String(error) });
    }
  }, [begin]);
  const join = useCallback((code: string) => begin(code, false), [begin]);

  useEffect(() => () => cancel.current?.(), []);

  return { ...state, show, join };
}
