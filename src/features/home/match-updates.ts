type Listener = () => void;

const listeners = new Set<Listener>();

// Lets the push watcher tell every open matches list to reload, without either knowing about the other.
export function onMatchesChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function announceMatchesChanged(): void {
  listeners.forEach((listener) => listener());
}
