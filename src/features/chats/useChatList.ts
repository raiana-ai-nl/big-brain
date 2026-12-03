import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { onMatchesChanged } from "@/features/home/match-updates";
import { useMatches, type Match } from "@/features/home/useMatches";
import type { ChatMessage } from "@/features/matches/useMatchChat";
import { bigBrain } from "@/lib/big-brain-api";

const POLL_MS = 15000;

export type ChatPreview = { match: Match; last: ChatMessage | null; at: string };

type LastMessages = Record<string, ChatMessage | null>;

// The last message of a match's chat: null when nobody wrote yet, undefined when it could not be read.
export async function lastMessage(matchId: string): Promise<ChatMessage | null | undefined> {
  try {
    const { messages } = await bigBrain<{ messages: ChatMessage[] }>("GET", `/matches/${encodeURIComponent(matchId)}/messages`);
    return messages.at(-1) ?? null;
  } catch {
    return undefined;
  }
}

async function lastMessages(ids: string[]): Promise<LastMessages> {
  const entries = await Promise.all(ids.map(async (id) => [id, await lastMessage(id)] as const));
  return Object.fromEntries(entries.filter((entry): entry is readonly [string, ChatMessage | null] => entry[1] !== undefined));
}

// Every chat you have: one per match you both said yes to, with its last message, most recent first.
export function useChatList() {
  const { accepted, loading, failed, refreshing, refresh } = useMatches();
  const [last, setLast] = useState<LastMessages>({});
  const ids = accepted.map((match) => match.id).join(",");

  const reload = useCallback(async () => {
    const loaded = await lastMessages(ids.split(",").filter(Boolean));
    setLast((current) => ({ ...current, ...loaded }));
  }, [ids]);

  useFocusEffect(
    useCallback(() => {
      void reload();
      const timer = setInterval(reload, POLL_MS);
      const stopPushes = onMatchesChanged(() => void reload());
      return () => {
        clearInterval(timer);
        stopPushes();
      };
    }, [reload]),
  );

  const chats: ChatPreview[] = accepted
    .map((match) => {
      const message = last[match.id] ?? null;
      return { match, last: message, at: message?.sentAt ?? match.createdAt };
    })
    .sort((a, b) => b.at.localeCompare(a.at));

  const refreshAll = useCallback(async () => {
    await Promise.all([refresh(), reload()]);
  }, [refresh, reload]);

  return { chats, loading, failed, refreshing, refresh: refreshAll };
}
