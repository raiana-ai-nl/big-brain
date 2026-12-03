import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { loadGraphFacts } from "@/features/met/connected/connection-summary";
import { ownPerson } from "@/linkedin/own-graph";

import { loadConnections, type Connection } from "./connections";
import { sharedKeys } from "./in-common";

type Loaded = { connections: Connection[]; mine: Set<string>; loading: boolean };

const NOTHING = new Set<string>();

async function load(): Promise<Omit<Loaded, "loading">> {
  const me = await ownPerson();
  const [connections, facts] = await Promise.all([loadConnections(), me ? loadGraphFacts(me.id) : null]);
  return { connections, mine: facts ? sharedKeys(facts) : NOTHING };
}

// The people you met, and your own skills and interests to mark what you share. Reloads each time the tab is opened,
// so someone you just met shows up.
export function useConnections(): Loaded & { reload: () => Promise<void> } {
  const [state, setState] = useState<Loaded>({ connections: [], mine: NOTHING, loading: true });

  const reload = useCallback(async () => {
    try {
      setState({ ...(await load()), loading: false });
    } catch {
      setState((s) => ({ ...s, loading: false }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { ...state, reload };
}
