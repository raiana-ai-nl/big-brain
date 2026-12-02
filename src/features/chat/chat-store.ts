export type ChatMessage = { id: string; fromMe: boolean; text: string; sentAt: string };

type Listener = () => void;

const byMatch = new Map<string, ChatMessage[]>();
const listeners = new Set<Listener>();

// Messages are kept on this phone until the server stores them. When it does, these two functions become
// GET and POST /matches/:id/messages, and a message push calls announceChatChanged.
export async function loadMessages(matchId: string): Promise<ChatMessage[]> {
  return byMatch.get(matchId) ?? [];
}

export async function sendMessage(matchId: string, text: string): Promise<ChatMessage> {
  const message: ChatMessage = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, fromMe: true, text, sentAt: new Date().toISOString() };
  byMatch.set(matchId, [...(byMatch.get(matchId) ?? []), message]);
  announceChatChanged();
  return message;
}

export function onChatChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function announceChatChanged(): void {
  listeners.forEach((listener) => listener());
}
