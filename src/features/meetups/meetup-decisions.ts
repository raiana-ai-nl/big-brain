import { File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";
import { Alert } from "react-native";

import { announceMatchesChanged } from "@/features/home/match-updates";
import type { Meetup } from "@/features/home/useMeetups";
import { bigBrain } from "@/lib/big-brain-api";

import { isExampleMeetup } from "./meetup-examples";

export type MeetupDecision = "GOING" | "NOT_GOING";

type Decisions = Record<string, MeetupDecision>;

const FILE = new File(Paths.document, "meetup-decisions.json");
const listeners = new Set<() => void>();
let cache: Decisions | null = null;

function read(): Decisions {
  if (cache) return cache;
  try {
    cache = FILE.exists ? (JSON.parse(FILE.textSync()) as Decisions) : {};
  } catch {
    cache = {};
  }
  return cache;
}

function save(next: Decisions): void {
  cache = next;
  FILE.write(JSON.stringify(cache));
  listeners.forEach((listener) => listener());
}

// Saves your answer on this phone right away, then sends it to Big Brain, which keeps it and counts it for the table.
// If the server does not take it, the phone goes back to what it showed before and says why. Example tables stay on the phone.
export function setMeetupDecision(meetupId: string, decision: MeetupDecision): void {
  const before = read();
  save({ ...before, [meetupId]: decision });
  if (isExampleMeetup({ id: meetupId } as Meetup)) return;
  bigBrain("POST", `/meetups/${encodeURIComponent(meetupId)}/decision`, { going: decision === "GOING" })
    .then(announceMatchesChanged)
    .catch((error) => {
      save(before);
      // For example a table you were not invited to that is full, or one that already started.
      Alert.alert("Could not save your answer", error instanceof Error ? error.message : String(error));
    });
}

// Your answer for a table: the server's once it has one, else what this phone saved (just pressed, or an example table).
export function decisionOf(meetup: Meetup, saved: Decisions): MeetupDecision | undefined {
  return meetup.myDecision && meetup.myDecision !== "PENDING" ? meetup.myDecision : saved[meetup.id];
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMeetupDecisions(): Decisions {
  return useSyncExternalStore(subscribe, read);
}
