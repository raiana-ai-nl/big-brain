import { useEffect, useState } from "react";

import { ownPerson } from "@/linkedin/own-graph";

import type { Met } from "../exchange";
import type { MeetState } from "../useMeetExchange";

import { exampleSummary, loadGraphFacts, type ConnectionSummary } from "./connection-summary";
import { ConnectedMoment } from "./ConnectedMoment";

const EXAMPLE: Met = { personId: "example", name: "Lucas Meyer", matchId: null, bothConfirmed: false, told: true };
const CONNECTING_MS = 600;
const SWAP_MS = 2600;

// Development only: plays the connected moment with a made-up person against your real graph, because a real swap
// needs two phones. Timed like a quick real exchange.
function PreviewRun({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<MeetState["phase"]>("connecting");
  const [summary, setSummary] = useState<ConnectionSummary | null>(null);

  useEffect(() => {
    const timers = [setTimeout(() => setPhase("exchanging"), CONNECTING_MS), setTimeout(() => setPhase("done"), SWAP_MS)];
    ownPerson()
      .then((me) => (me ? loadGraphFacts(me.id) : null))
      .then((mine) => mine && setSummary(exampleSummary(mine)))
      .catch(() => undefined);
    return () => timers.forEach(clearTimeout);
  }, []);

  return <ConnectedMoment visible phase={phase} met={phase === "done" ? EXAMPLE : null} summary={summary} onClose={onClose} onMeetAnother={onClose} />;
}

export function ConnectedPreview({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return visible ? <PreviewRun onClose={onClose} /> : null;
}
