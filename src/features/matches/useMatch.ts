import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { normalise, type Match } from "@/features/home/useMatches";
import { bigBrain } from "@/lib/big-brain-api";

type MatchState = { match: Match | null; error: string | null; deciding: boolean; decide: (accept: boolean) => Promise<void> };

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// One match from the server, for its detail page (also opened from a push), with Pass and Meet.
export function useMatch(id: string | undefined): MatchState {
  const [match, setMatch] = useState<Match | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deciding, setDeciding] = useState(false);

  // Reloads when the page comes back into view, so it shows what changed meanwhile (the two met).
  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      let active = true;
      bigBrain<Match>("GET", `/matches/${encodeURIComponent(id)}`)
        .then((loaded) => active && setMatch(normalise(loaded)))
        .catch((e) => active && setError(message(e)));
      return () => {
        active = false;
      };
    }, [id]),
  );

  const decide = useCallback(
    async (accept: boolean) => {
      if (!id) return;
      setDeciding(true);
      try {
        const updated = await bigBrain<Match>("POST", `/matches/${encodeURIComponent(id)}/decision`, { accept });
        setMatch(normalise(updated));
      } catch (e) {
        setError(message(e));
      } finally {
        setDeciding(false);
      }
    },
    [id],
  );

  return { match, error, deciding, decide };
}
