import { useCallback, useEffect, useState } from "react";

import { loadMessages, onChatChanged, sendMessage, type ChatMessage } from "./chat-store";

type ChatState = { messages: ChatMessage[]; send: (text: string) => Promise<void> };

// The messages with one match, oldest first, reloaded whenever a message is sent or arrives.
export function useChat(matchId: string | undefined): ChatState {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    if (!matchId) return;
    let active = true;
    const load = () => loadMessages(matchId).then((loaded) => active && setMessages(loaded));
    void load();
    const stop = onChatChanged(load);
    return () => {
      active = false;
      stop();
    };
  }, [matchId]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!matchId || trimmed === "") return;
      await sendMessage(matchId, trimmed);
    },
    [matchId],
  );

  return { messages, send };
}
