import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { bigBrain } from "@/lib/big-brain-api";

import { onMatchesChanged } from "./match-updates";

type Decision = "PENDING" | "ACCEPTED" | "DECLINED";

export type MatchedPerson = { name: string | null; headline: string | null; skills: string[]; interests?: string[] };

// A match as the server sends it. `personName` arrives before anyone accepted, so the app never shows it.
export type Match = {
  id: string;
  status: Decision;
  myDecision: Decision;
  score: number;
  sharedSkills: string[];
  /** Interests both have, including topics of their meetings. */
  sharedInterests: string[];
  sharedLanguages: string[];
  /** Fields of study both have, and schools both went to. School names come once both accepted; the count from the start. Missing on older servers. */
  sharedFields?: string[];
  sharedSchools?: string[];
  sharedSchoolCount?: number;
  /** Similar, not the same: pairs of [yours, theirs]. Missing on older servers. */
  similarTopics?: [string, string][];
  /** Why the two of you match, written by the server's agent. Null until it has looked at the pair. */
  description?: string | null;
  /** How your two companies belong together: in the same field, or one offering what the other uses. Never for colleagues. */
  companyFit?: ("similar" | "services")[];
  createdAt: string;
  person: MatchedPerson | null;
  // The event that was on when the match was made. Missing on older servers, null when the server has no events.
  event?: { id: string; name: string } | null;
  // The match score as a percentage (1 to 99). Missing on older servers.
  fit?: number;
  // True once the two confirmed they met in person. Missing on older servers.
  met?: boolean;
};

type MatchesState = {
  toReview: Match[];
  accepted: Match[];
  waiting: Match[];
  passed: Match[];
  loading: boolean;
  failed: boolean;
  /** True only while a pull-to-refresh is running; background reloads stay silent. */
  refreshing: boolean;
  refresh: () => Promise<void>;
  decide: (id: string, accept: boolean) => Promise<void>;
};

const POLL_MS = 20000;
const MIN_REFRESH_MS = 1100;

// Older servers leave some lists out; treat a missing list as empty.
export function normalise(match: Match): Match {
  return { ...match, sharedSkills: match.sharedSkills ?? [], sharedInterests: match.sharedInterests ?? [], sharedLanguages: match.sharedLanguages ?? [], score: match.score ?? match.sharedSkills?.length ?? 0 };
}

// The signed-in person's matches: the ones still waiting for their decision, and the ones both people accepted.
export function useMatches(): MatchesState {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(
    () =>
      bigBrain<{ matches: Match[] }>("GET", "/matches")
        .then(({ matches: loaded }) => {
          if (!mounted.current) return;
          setMatches(loaded.map(normalise));
          setFailed(false);
        })
        .catch(() => mounted.current && setFailed(true))
        .finally(() => mounted.current && setLoading(false)),
    [],
  );

  useEffect(() => {
    mounted.current = true;
    void load();
    const timer = setInterval(load, POLL_MS);
    const stopPushes = onMatchesChanged(load);
    const foreground = AppState.addEventListener("change", (state) => state === "active" && load());
    return () => {
      mounted.current = false;
      clearInterval(timer);
      stopPushes();
      foreground.remove();
    };
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([load(), new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS))]);
    if (mounted.current) setRefreshing(false);
  }, [load]);

  const decide = useCallback(async (id: string, accept: boolean) => {
    const decision: Decision = accept ? "ACCEPTED" : "DECLINED";
    setMatches((current) => current.map((m) => (m.id === id ? { ...m, myDecision: decision } : m)));
    try {
      const updated = await bigBrain<Match>("POST", `/matches/${encodeURIComponent(id)}/decision`, { accept });
      setMatches((current) => current.map((m) => (m.id === id ? normalise(updated) : m)));
    } catch {
      setMatches((current) => current.map((m) => (m.id === id ? { ...m, myDecision: "PENDING" } : m)));
    }
  }, []);

  const newestFirst = [...matches].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    toReview: newestFirst.filter((m) => m.myDecision === "PENDING"),
    accepted: newestFirst.filter((m) => m.status === "ACCEPTED"),
    waiting: newestFirst.filter((m) => m.myDecision === "ACCEPTED" && m.status !== "ACCEPTED"),
    passed: newestFirst.filter((m) => m.myDecision === "DECLINED"),
    loading,
    failed,
    refreshing,
    refresh,
    decide,
  };
}
