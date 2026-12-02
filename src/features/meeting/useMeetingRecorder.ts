import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from "expo-audio";
import { File } from "expo-file-system";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";

import { addRecordedChunk, updateMeeting } from "./meeting-store";
import { transcribeMeeting } from "./transcription-queue";

// expo-audio cannot hand out audio while recording, so the meeting is recorded as a series of
// files: every CHUNK_MS the current file is closed, queued for transcription, and a new one starts.
// Switching files leaves a gap of a few milliseconds.
export const CHUNK_MS = 30_000;
const MIN_CHUNK_MS = 1_000; // shorter tails are dropped; OpenAI rejects near-empty audio
const KEEP_AWAKE_TAG = "meeting-recording";

// Speech: mono AAC at 64 kbit/s is about 240 KB per 30 s, far under OpenAI's 25 MB limit.
const OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: 64_000,
  directory: "document",
  isMeteringEnabled: true,
};

export type RecorderPhase = "idle" | "starting" | "recording" | "stopping";

export function useMeetingRecorder(meetingId: string) {
  const recorder = useAudioRecorder(OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 250);
  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const current = useRef({ index: 0, startedAt: 0, offsetMs: 0 });
  const rotateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const active = useRef(false);

  // Start, rotate and stop each touch the one native recorder, so they run strictly one after another.
  const serial = (step: () => Promise<void>) => {
    queue.current = queue.current.then(step, step);
    return queue.current;
  };

  async function startChunk(index: number, offsetMs: number) {
    // Always pass the full options: on iOS they replace the recorder's options instead of merging,
    // so `{ fileName }` alone records raw PCM in a CAF file (named .m4a), which OpenAI rejects.
    await recorder.prepareToRecordAsync({ ...OPTIONS, fileName: `${meetingId}-${index}` });
    recorder.record({});
    current.current = { index, startedAt: Date.now(), offsetMs };
    rotateTimer.current = setTimeout(() => void serial(rotate), CHUNK_MS);
  }

  // Closes the file being recorded and hands it to the transcription queue. Returns where the next chunk starts.
  async function finishChunk(): Promise<number> {
    if (rotateTimer.current) clearTimeout(rotateTimer.current);
    rotateTimer.current = null;
    await recorder.stop();
    const { index, startedAt: chunkStart, offsetMs } = current.current;
    const durationMs = Date.now() - chunkStart;
    const uri = recorder.uri;
    if (uri) {
      const file = new File(uri);
      if (durationMs < MIN_CHUNK_MS) {
        if (file.exists) file.delete();
      } else if (file.exists) {
        addRecordedChunk(meetingId, file, { index, offsetMs, durationMs });
        transcribeMeeting(meetingId);
      }
    }
    return offsetMs + durationMs;
  }

  async function rotate() {
    if (!active.current) return;
    try {
      const offset = await finishChunk();
      await startChunk(current.current.index + 1, offset);
    } catch (e) {
      // e.g. a phone call took the microphone: keep what was recorded and end the meeting.
      setError(e instanceof Error ? e.message : String(e));
      await endRecording();
    }
  }

  async function endRecording() {
    active.current = false;
    setPhase("stopping");
    try {
      if (recorder.isRecording || rotateTimer.current) await finishChunk();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    updateMeeting(meetingId, (m) => ({ ...m, status: "transcribing", endedAt: new Date().toISOString() }));
    transcribeMeeting(meetingId);
    await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    void deactivateKeepAwake(KEEP_AWAKE_TAG);
    setPhase("idle");
  }

  const start = () =>
    serial(async () => {
      if (active.current) return;
      setError(null);
      setPhase("starting");
      try {
        const { granted } = await requestRecordingPermissionsAsync();
        if (!granted) throw new Error("Microphone access is off. Turn it on in Settings to record the meeting.");
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true, allowsBackgroundRecording: true });
        await activateKeepAwakeAsync(KEEP_AWAKE_TAG);
        active.current = true;
        const begin = Date.now();
        updateMeeting(meetingId, (m) => ({ ...m, status: "recording", startedAt: new Date(begin).toISOString() }));
        await startChunk(0, 0);
        setStartedAt(begin);
        setPhase("recording");
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        if (active.current) {
          await endRecording();
        } else {
          setPhase("idle");
          void deactivateKeepAwake(KEEP_AWAKE_TAG);
        }
      }
    });

  const stop = () =>
    serial(async () => {
      if (active.current) await endRecording();
    });

  // Ticks the clock while recording.
  useEffect(() => {
    if (phase !== "recording") return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [phase]);

  // Leaving the screen is blocked while recording; this only clears the timer if it unmounts anyway.
  useEffect(
    () => () => {
      if (rotateTimer.current) clearTimeout(rotateTimer.current);
      void deactivateKeepAwake(KEEP_AWAKE_TAG);
    },
    [],
  );

  return {
    phase,
    error,
    elapsedMs: phase === "recording" && startedAt ? Math.max(0, now - startedAt) : 0,
    // Microphone level 0…1 from the recorder's dB metering (-60 dB and below is silence).
    level: phase === "recording" ? Math.min(1, Math.max(0, ((recorderState.metering ?? -60) + 60) / 60)) : 0,
    start,
    stop,
  };
}
