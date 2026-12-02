import { useEffect, useState } from "react";

const SCRAMBLE_CHARS = "abcdef0123456789_";
const FRAME_MS = 50;
const MILLISECONDS = 1000;

function scrambled(target: string, settled: number): string {
  let text = target.slice(0, settled);
  for (let i = settled; i < target.length; i++) text += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
  return text;
}

// Shows `from` until `active`, then scrambles letter by letter into `to` over `seconds`.
export function useScrambledText(from: string, to: string, active: boolean, seconds: number): string {
  const [text, setText] = useState(to);

  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const progress = Math.min(1, (Date.now() - started) / MILLISECONDS / seconds);
      setText(scrambled(to, Math.floor(progress * to.length)));
      if (progress >= 1) clearInterval(timer);
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [to, active, seconds]);

  return active ? text : from;
}
