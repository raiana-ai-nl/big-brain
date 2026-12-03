import { joinBigBrain } from "@/features/braive/device";
import { exportGraph, syncGraph } from "@/features/braive/sync";
import { bigBrain } from "@/lib/big-brain-api";
import { auth } from "@/lib/firebase";
import { ownerStatement, ownPerson } from "@/linkedin/own-graph";

import { nearbyExchange } from "../../../modules/nearby-exchange";
import { query, transaction } from "../../../modules/relate-store";
import { forSending, importStatements, metStatement, parseMessage, type ConnectionInterest, type ExchangeMessage } from "./exchange-graph";

export type ExchangePhase = "looking" | "connecting" | "exchanging";

// The person met. `matchId`: the accepted match with them, if any; `bothConfirmed`: both phones reported it;
// `told`: whether Big Brain could be reached at all.
export type Met = { personId: string; name: string | null; matchId: string | null; bothConfirmed: boolean; told: boolean };

type Handlers = { onPhase: (phase: ExchangePhase) => void; onDone: (met: Met) => void; onFailed: (message: string) => void };

// Long enough for the "done" this phone just sent to reach the other one before the link is closed.
const CLOSE_DELAY_MS = 1_500;
// A swap takes a second or two; a phone that went quiet for this long is not coming back.
const SWAP_TIMEOUT_MS = 30_000;
const NOT_FOUND = "Could not find the other phone. Keep both phones on this screen, close together, and check the code.";

const text = (error: unknown) => (error instanceof Error ? error.message : String(error));

// The interests of the people this phone's person met before, counted and without the people.
// `to` is who they go to: their own interests are not sent back to them as someone else's.
async function connectionInterests(to: string): Promise<ConnectionInterest[]> {
  const rows = await query(
    `MATCH (p:Person)-[r:INTERESTED_IN]->(i:Interest)
     WHERE r.fromPerson IS NOT NULL AND p.id = r.fromPerson AND p.id <> $to AND i.key IS NOT NULL
     RETURN i.key AS key, i.name AS name, count(DISTINCT p) AS people`,
    { to },
  );
  return rows.map((row) => ({ key: String(row.key), name: String(row.name ?? row.key), people: Number(row.people) }));
}

// Tells Big Brain the two met, then pushes this phone's graph so its MET relationship arrives too.
// Neither is needed for the graphs on the phones; the next sync catches up if this fails.
async function tellBigBrain(mine: string, other: string): Promise<{ matchId: string | null; bothConfirmed: boolean; told: boolean }> {
  try {
    const result = await bigBrain<{ matchId: string | null; met: boolean }>("POST", "/met", { personId: other });
    const device = await joinBigBrain(mine);
    await syncGraph(device.id);
    return { matchId: result.matchId, bothConfirmed: result.met, told: true };
  } catch {
    return { matchId: null, bothConfirmed: false, told: false };
  }
}

// Swaps graphs with the nearby phone that holds the same code: each says who it is, sends its own
// graph, saves the other's, and says "done". With `timeoutMs`, gives up when no phone was found in that time.
// Returns the function that cancels it.
export function startExchange(code: string, timeoutMs: number | null, handlers: Handlers): () => void {
  let over = false;
  let saved: { personId: string; name: string | null } | null = null;
  let me: { id: string } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const close = () => {
    over = true;
    clearTimeout(timer);
    subscriptions.forEach((s) => s.remove());
  };
  const cancel = () => {
    if (over) return;
    close();
    void nearbyExchange.stop();
  };
  const fail = (message: string) => {
    if (over) return;
    cancel();
    handlers.onFailed(message);
  };
  // This phone has the other's graph: that is what counts here, whatever happens to the link after.
  const finish = () => {
    if (over || !saved || !me) return;
    close();
    setTimeout(() => void nearbyExchange.stop(), CLOSE_DELAY_MS);
    const { personId, name } = saved;
    void tellBigBrain(me.id, personId).then((told) => handlers.onDone({ personId, name, ...told }));
  };
  const send = (message: ExchangeMessage) => nearbyExchange.send(JSON.stringify(message));

  const receive = async (message: ExchangeMessage) => {
    if (message.type === "done") return finish();
    if (!me) throw new Error("This phone has no profile yet");
    if (message.type === "hello") {
      const [graph, theirs] = await Promise.all([exportGraph(), connectionInterests(message.personId)]);
      return send({ type: "graph", personId: me.id, graph: forSending(graph, me.id), connectionInterests: theirs });
    }
    const uid = auth.currentUser?.uid;
    await transaction([
      ...(uid ? [ownerStatement(me.id, uid)] : []),
      ...importStatements(message.personId, me.id, message.graph, message.connectionInterests),
      metStatement(me.id, message.personId, new Date().toISOString()),
    ]);
    const person = message.graph.nodes.find((n) => n.id === message.personId);
    const name = person?.properties.name;
    saved = { personId: message.personId, name: typeof name === "string" ? name : null };
    await send({ type: "done" });
  };

  const subscriptions = [
    nearbyExchange.addListener("onState", ({ state }) => {
      if (over) return;
      if (state === "connecting") handlers.onPhase("connecting");
      if (state === "disconnected") return saved ? finish() : fail("The connection to the other phone dropped. Try again.");
      if (state !== "connected") return;
      clearTimeout(timer);
      timer = setTimeout(() => (saved ? finish() : fail("The other phone stopped answering. Try again.")), SWAP_TIMEOUT_MS);
      handlers.onPhase("exchanging");
      send({ type: "hello", personId: me?.id ?? "" }).catch((error) => fail(`Could not reach the other phone: ${text(error)}`));
    }),
    nearbyExchange.addListener("onMessage", (event) => {
      const message = parseMessage(event.text);
      if (over || !message) return;
      receive(message).catch((error) => fail(`Could not save their graph: ${text(error)}`));
    }),
    nearbyExchange.addListener("onError", ({ message }) => fail(message)),
  ];

  handlers.onPhase("looking");
  ownPerson()
    .then(async (person) => {
      if (over) return;
      if (!person) return fail("Create your graph first: there is nothing to share yet.");
      me = person;
      await nearbyExchange.start(code);
      if (timeoutMs !== null) timer = setTimeout(() => fail(NOT_FOUND), timeoutMs);
    })
    .catch((error) => fail(text(error)));

  return cancel;
}
