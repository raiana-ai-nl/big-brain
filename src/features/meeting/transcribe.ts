import type { File } from "expo-file-system";

import { bigBrainUpload } from "@/lib/big-brain-api";

// Transcription runs on the Big Brain server (POST /api/v1/transcriptions), which holds the OpenAI
// key; the phone only sends its Firebase ID token. The audio is not stored there.
const TIMEOUT_MS = 150_000; // a little over the server's own OpenAI timeout

export type Transcription = { text: string; languages: string[] };

// Transcribes one recorded chunk. `prompt` is the end of the previous chunk's text, so words cut at
// the boundary and names keep their spelling across chunks.
export async function transcribeAudio(file: File, prompt?: string): Promise<Transcription> {
  const query = prompt ? `?prompt=${encodeURIComponent(prompt)}` : "";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const { text, languages } = await bigBrainUpload<Transcription>(`/transcriptions${query}`, file, "audio/mp4", controller.signal);
    return { text: text.trim(), languages };
  } catch (error) {
    if (controller.signal.aborted) throw new Error("Transcription timed out");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
