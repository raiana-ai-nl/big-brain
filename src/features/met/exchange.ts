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
// A "hello" sent the moment the link comes up can be lost when the other phone is a beat behind, so it is repeated.
const HELLO_EVERY_MS = 2_000;
const HELLO_TRIES = 5;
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
// graph, saves the other's, and says "done". A phone that gets the other's graph without having been asked for
// its own sends it anyway, so a lost "hello" cannot leave the swap one-way. With `timeoutMs`, gives up when no phone was found in that time.
// Returns the function that cancels it.
export function startExchange(code: string, timeoutMs: number | null, handlers: Handlers): () => void {
  let over = false;
  let saved: { personId: string; name: string | null } | null = null;
  let me: { id: string } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hellos: ReturnType<typeof setInterval> | undefined;
  // Whether this phone's own graph is on its way: it is sent once, whichever message asks for it first.
  let sent = false;

  const close = () => {
    over = true;
    clearTimeout(timer);
    clearInterval(hellos);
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
  // Sends this phone's graph to the other person, once. If sending fails it may be tried again.
  const sendMine = async (to: string) => {
    if (sent || !me) return;
    sent = true;
    clearInterval(hellos);
    try {
      const [graph, theirs] = await Promise.all([exportGraph(), connectionInterests(to)]);
      await send({ type: "graph", personId: me.id, graph: forSending(graph, me.id), connectionInterests: theirs });
    } catch (error) {
      sent = false;
      throw error;
    }
  };

  const receive = async (message: ExchangeMessage) => {
    if (message.type === "done") return finish();
    if (!me) throw new Error("This phone has no profile yet");
    if (message.type === "hello") return sendMine(message.personId);
    // Their graph arrived although their "hello" did not: they still need ours, or the swap would be one-way.
    // If that fails, theirs is still saved first; the swap then ends with a message that says it was one-way.
    const notSent = await sendMine(message.personId).then(
      () => null,
      (error: unknown) => text(error),
    );
    const uid = auth.currentUser?.uid;
    await transaction([
      ...(uid ? [ownerStatement(me.id, uid)] : []),
      ...importStatements(message.personId, me.id, message.graph, message.connectionInterests),
      metStatement(me.id, message.personId, new Date().toISOString()),
    ]);
    const person = message.graph.nodes.find((n) => n.id === message.personId);
    const name = person?.properties.name;
    saved = { personId: message.personId, name: typeof name === "string" ? name : null };
    if (notSent) throw new Error(`their graph is on this phone, but yours could not be sent to them (${notSent}). Swap again.`);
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
      const hello = () => send({ type: "hello", personId: me?.id ?? "" });
      hello().catch((error) => fail(`Could not reach the other phone: ${text(error)}`));
      // Until the other phone asked for our graph or sent its own, say hello again a few times.
      let tries = 1;
      hellos = setInterval(() => {
        if (over || sent || saved || tries++ >= HELLO_TRIES) return clearInterval(hellos);
        hello().catch(() => undefined);
      }, HELLO_EVERY_MS);
    }),
    nearbyExchange.addListener("onMessage", (event) => {
      const message = parseMessage(event.text);
      if (over || !message) return;
      receive(message).catch((error) => fail(`The swap did not finish: ${text(error)}`));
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
