import { useCallback, useEffect, useRef, useState } from "react";

import { onMatchesChanged } from "@/features/home/match-updates";
import { bigBrain } from "@/lib/big-brain-api";

// A chat message as the server sends it: `mine` says which side wrote it.
export type ChatMessage = { id: number; mine: boolean; text: string; sentAt: string };

type ChatState = { messages: ChatMessage[]; sending: boolean; error: string | null; send: (text: string) => Promise<boolean> };

const POLL_MS = 4000;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Adds messages the list does not have yet, keeping the order the server gave them.
function merged(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const known = new Set(current.map((m) => m.id));
  const fresh = incoming.filter((m) => !known.has(m.id));
  return fresh.length === 0 ? current : [...current, ...fresh].sort((a, b) => a.id - b.id);
}

// The chat with a match. It exists only once both accepted, so pass `open` as false until then.
// While open it asks the server every few seconds for messages after the last one it has, and right away on a push.
export function useMatchChat(matchId: string | undefined, open: boolean): ChatState {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastId = useRef(0);

  useEffect(() => {
    lastId.current = messages.at(-1)?.id ?? 0;
  }, [messages]);

  useEffect(() => {
    if (!matchId || !open) return;
    let active = true;
    const load = () =>
      bigBrain<{ messages: ChatMessage[] }>("GET", `/matches/${encodeURIComponent(matchId)}/messages?after=${lastId.current}`)
        .then(({ messages: loaded }) => {
          if (!active) return;
          setMessages((current) => merged(current, loaded ?? []));
          setError(null);
        })
        .catch((e) => active && setError(message(e)));
    load();
    const timer = setInterval(load, POLL_MS);
    const stopPushes = onMatchesChanged(load);
    return () => {
      active = false;
      clearInterval(timer);
      stopPushes();
    };
  }, [matchId, open]);

  // Returns whether the message was sent, so the input is cleared only then.
  const send = useCallback(
    async (text: string) => {
      const body = text.trim();
      if (!matchId || !body) return false;
      setSending(true);
      try {
        const sent = await bigBrain<ChatMessage>("POST", `/matches/${encodeURIComponent(matchId)}/messages`, { text: body });
        setMessages((current) => merged(current, [sent]));
        setError(null);
        return true;
      } catch (e) {
        setError(message(e));
        return false;
      } finally {
        setSending(false);
      }
    },
    [matchId],
  );

  return { messages, sending, error, send };
}
