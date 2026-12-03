import { useEffect, useState } from "react";

import { useMatches } from "@/features/home/useMatches";
import { loadGraphFacts } from "@/features/met/connected/connection-summary";
import { ownPerson } from "@/linkedin/own-graph";

import { firstName, initialsOf, loadConnections, loadThirdParty, type Connection, type ThirdPartyInterest } from "./connections";
import { compare, type Comparison } from "./in-common";

type Loaded = { id: string; connection: Connection | null; comparison: Comparison | null; myInitial: string; thirdParty: ThirdPartyInterest[] };
type PersonState = Omit<Loaded, "id" | "connection"> & { connection: Connection | null | undefined; chatMatchId: string | null };

const ME = "Y";

async function load(id: string): Promise<Loaded> {
  const connection = (await loadConnections()).find((c) => c.id === id) ?? null;
  const me = await ownPerson();
  const myInitial = initialsOf(me?.name ?? null).charAt(0) || ME;
  if (!connection || !me) return { id, connection, comparison: null, myInitial, thirdParty: [] };
  const [mine, theirs, thirdParty] = await Promise.all([loadGraphFacts(me.id), loadGraphFacts(id), loadThirdParty(id)]);
  return { id, connection, comparison: compare(mine, theirs, firstName(connection)), myInitial, thirdParty };
}

// One connection, compared with your own graph. `connection` is undefined while loading and null when not on this
// phone. A chat is offered when you are also an accepted match (matched by name: the server's match has no person id).
export function usePerson(id: string): PersonState {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const { accepted } = useMatches();

  useEffect(() => {
    let active = true;
    load(id)
      .catch((): Loaded => ({ id, connection: null, comparison: null, myInitial: ME, thirdParty: [] }))
      .then((result) => active && setLoaded(result));
    return () => {
      active = false;
    };
  }, [id]);

  const current = loaded?.id === id ? loaded : null;
  const name = current?.connection?.name;
  const chatMatchId = (name && accepted.find((match) => match.person?.name === name)?.id) || null;
  return {
    connection: current ? current.connection : undefined,
    comparison: current?.comparison ?? null,
    myInitial: current?.myInitial ?? ME,
    thirdParty: current?.thirdParty ?? [],
    chatMatchId,
  };
}
