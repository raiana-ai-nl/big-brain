import { useCallback, useEffect, useState } from "react";

import { bigBrain } from "@/lib/big-brain-api";

type Decision = "PENDING" | "ACCEPTED" | "DECLINED";

export type MatchedPerson = { name: string | null; headline: string | null; skills: string[]; interests?: string[] };

// Where and when the two can meet: times are UTC, to be shown in the venue's `timezone`.
export type MatchMeeting = { place: string; venue: string; startsAt: string; endsAt: string; timezone: string };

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
  createdAt: string;
  person: MatchedPerson | null;
  // Missing on older servers, null when no table was free.
  meeting?: MatchMeeting | null;
  // True when the meeting time was taken before both accepted: the server refuses an accept.
  expired?: boolean;
  expiredReason?: "TIME_TAKEN" | "TIMED_OUT" | null;
  /** Fit from 0 to 100, once the server sends it. */
  fit?: number | null;
};

type MatchesState = {
  toReview: Match[];
  accepted: Match[];
  waiting: Match[];
  passed: Match[];
  loading: boolean;
  failed: boolean;
  decide: (id: string, accept: boolean) => Promise<void>;
};

const POLL_MS = 20000;

// Older servers leave some lists out; treat a missing list as empty.
export function normalise(match: Match): Match {
  return { ...match, sharedSkills: match.sharedSkills ?? [], sharedInterests: match.sharedInterests ?? [], sharedLanguages: match.sharedLanguages ?? [], score: match.score ?? match.sharedSkills?.length ?? 0 };
}

// The signed-in person's matches: the ones still waiting for their decision, and the ones both people accepted.
export function useMatches(): MatchesState {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () =>
      bigBrain<{ matches: Match[] }>("GET", "/matches")
        .then(({ matches: loaded }) => {
          if (!active) return;
          setMatches(loaded.map(normalise));
          setFailed(false);
        })
        .catch(() => active && setFailed(true))
        .finally(() => active && setLoading(false));
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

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
    decide,
  };
}
