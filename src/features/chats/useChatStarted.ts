import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { lastMessage } from "./useChatList";

// Whether anyone wrote in a match's chat yet. Checked each time the screen comes into view, so it is
// up to date after you come back from the chat. False until both accepted, and while it is unknown.
export function useChatStarted(matchId: string | undefined, accepted: boolean): boolean {
  const [started, setStarted] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!matchId || !accepted) return;
      let active = true;
      lastMessage(matchId).then((last) => {
        if (active && last !== undefined) setStarted(last !== null);
      });
      return () => {
        active = false;
      };
    }, [matchId, accepted]),
  );

  return started;
}
