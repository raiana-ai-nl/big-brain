import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, type RefObject } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { useMeeting, type Meeting, type MeetingChunk } from "@/features/meeting/meeting-store";
import { retryPublishMeeting } from "@/features/meeting/meeting-graph";
import { refreshParticipants, registerMeeting, retryRegisterMeeting } from "@/features/meeting/participation";
import { retryMeetingTopics } from "@/features/meeting/topics";
import { retryFailedChunks } from "@/features/meeting/transcription-queue";
import { useMeetingRecorder } from "@/features/meeting/useMeetingRecorder";
import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";

const RECORDING_RED = "#d64545";
// Who joined is fetched on the organiser's push, and also this often while the screen is open
// (a push can be late or lost, and the simulator gets none).
const PARTICIPANTS_POLL_MS = 10_000;

const clock = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

function statusLine(meeting: Meeting, recording: boolean): string {
  const done = meeting.chunks.filter((c) => c.status === "done").length;
  if (recording) return "Recording. The transcript fills in as you talk.";
  switch (meeting.status) {
    case "ready":
      return "Start recording when everyone is ready.";
    case "recording":
    case "transcribing":
      return `Finishing the transcript: ${done} of ${meeting.chunks.length} parts done.`;
    case "done":
      return "Transcript saved on this phone.";
  }
}

// The meeting's subjects of conversation, most important first, once the transcript is complete.
function Topics({ meeting }: { meeting: Meeting }) {
  if (meeting.status !== "done" || !meeting.topicsStatus) return null;
  if (meeting.topicsStatus === "failed") {
    return (
      <View style={styles.topicsNote}>
        <Text style={[styles.note, styles.failed]}>Could not find the topics: {meeting.topicsError}</Text>
        <Pressable onPress={() => retryMeetingTopics(meeting.id)} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Retry topics</Text>
        </Pressable>
      </View>
    );
  }
  if (meeting.topicsStatus !== "done") return <Text style={styles.note}>Finding the topics of conversation…</Text>;
  const topics = meeting.topics ?? [];
  if (topics.length === 0) return <Text style={styles.note}>No topics found in this conversation.</Text>;
  return (
    <View style={styles.pills} accessibilityLabel={`Topics: ${topics.map((t) => t.name).join(", ")}`}>
      {topics.map((topic) => (
        <View key={topic.name} style={styles.pill}>
          <Text style={styles.pillText}>{topic.name}</Text>
        </View>
      ))}
    </View>
  );
}

// After the topics: the meeting and its topics are added to the graph and pushed to Big Brain.
function Published({ meeting }: { meeting: Meeting }) {
  if (meeting.topicsStatus !== "done" || !meeting.publishStatus) return null;
  if (meeting.publishStatus === "failed") {
    return (
      <View style={styles.topicsNote}>
        <Text style={[styles.note, styles.failed]}>Could not add the meeting to Big Brain: {meeting.publishError}</Text>
        <Pressable onPress={() => retryPublishMeeting(meeting.id)} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Sync again</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <Text style={styles.note}>
      {meeting.publishStatus === "done"
        ? "Topics added to your interests and synced with Big Brain."
        : "Adding the meeting to your graph and Big Brain…"}
    </Text>
  );
}

// A meeting this phone joined: recorded on the organiser's phone, so only its details and topics are
// here (no transcript).
function JoinedMeeting({ meeting }: { meeting: Meeting }) {
  const minutes = meeting.durationMs ? Math.max(1, Math.round(meeting.durationMs / 60_000)) : null;
  const when = meeting.startedAt ? new Date(meeting.startedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : null;
  return (
    <>
      <Text style={styles.note}>
        Organised by {meeting.organiser?.name ?? "someone else"}
        {when ? ` · ${when}` : ""}
        {minutes ? ` · ${minutes} min` : ""}
      </Text>
      <Topics meeting={meeting} />
      <Published meeting={meeting} />
      <Text style={styles.note}>The transcript stays with the organiser.</Text>
    </>
  );
}

// The QR code participants scan to join (until the meeting is done), and who joined so far.
function JoinCard({ meeting }: { meeting: Meeting }) {
  const participants = meeting.participants ?? [];
  const open = meeting.status !== "done";
  if (!open && participants.length === 0) return null;
  return (
    <View style={styles.join}>
      {open && meeting.registerStatus === "done" && meeting.joinUrl ? (
        <View style={styles.qrRow}>
          <View style={styles.qrCode}>
            <QRCode value={meeting.joinUrl} size={112} color={palette.ink} backgroundColor="#ffffff" ecl="M" />
          </View>
          <Text style={[styles.note, styles.qrNote]}>Others scan this with their camera to join the meeting.</Text>
        </View>
      ) : open && meeting.registerStatus === "failed" ? (
        <View style={styles.topicsNote}>
          <Text style={[styles.note, styles.failed]}>No QR code: {meeting.registerError}</Text>
          <Pressable onPress={() => retryRegisterMeeting(meeting.id)} style={styles.button} accessibilityRole="button">
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : open ? (
        <Text style={styles.note}>Preparing the QR code…</Text>
      ) : null}
      {participants.length > 0 ? (
        <View style={styles.pills} accessibilityLabel={`Joined: ${participants.map((p) => p.name ?? p.personId).join(", ")}`}>
          <Text style={styles.qrLabel}>JOINED</Text>
          {participants.map((p) => (
            <View key={p.personId} style={[styles.pill, styles.personPill]}>
              <Text style={[styles.pillText, styles.personPillText]}>{p.name ?? p.personId}</Text>
            </View>
          ))}
        </View>
      ) : open && meeting.registerStatus === "done" ? (
        <Text style={styles.note}>Nobody has joined yet.</Text>
      ) : null}
    </View>
  );
}

function ChunkText({ chunk }: { chunk: MeetingChunk }) {
  const at = <Text style={styles.at}>{clock(chunk.offsetMs)} </Text>;
  switch (chunk.status) {
    case "done":
      return (
        <Text style={styles.text}>
          {at}
          {chunk.text || <Text style={styles.muted}>(nothing said)</Text>}
        </Text>
      );
    case "failed":
      return (
        <Text style={[styles.text, styles.failed]}>
          {at}
          Could not transcribe: {chunk.error}
        </Text>
      );
    default:
      return (
        <Text style={[styles.text, styles.muted]}>
          {at}
          {chunk.status === "transcribing" ? "Transcribing…" : "Waiting to transcribe…"}
        </Text>
      );
  }
}

export default function MeetingScreen() {
  useOnboardingFonts();
  const { id } = useLocalSearchParams<{ id: string }>();
  const meeting = useMeeting(id);
  const recorder = useMeetingRecorder(id);
  const scroll = useRef<ScrollViewInstance>(null);
  const status = meeting?.status;
  const registered = meeting?.registerStatus;

  const joined = !!meeting?.organiser;

  // Register with Big Brain for the QR code while the meeting is still open.
  useEffect(() => {
    if (status && status !== "done") registerMeeting(id);
  }, [id, status]);

  // Keep the participants current while this screen is open.
  useEffect(() => {
    if (registered !== "done" || joined) return;
    const poll = () => void refreshParticipants(id).catch(() => undefined);
    poll();
    const timer = setInterval(poll, PARTICIPANTS_POLL_MS);
    return () => clearInterval(timer);
  }, [id, registered, joined]);

  if (!meeting) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.title}>Meeting not found</Text>
        <Pressable onPress={() => router.back()} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Back</Text>
        </Pressable>
      </View>
    );
  }

  const busy = recorder.phase !== "idle";

  return (
    <View style={styles.screen}>
      {/* No swipe-back while recording: leaving would cut the recording off. */}
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !busy }} />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} disabled={busy} hitSlop={12} accessibilityRole="button">
          <Text style={[styles.back, busy && styles.disabled]}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {meeting.title}
        </Text>
      </View>

      {joined ? (
        <JoinedMeeting meeting={meeting} />
      ) : (
        <OwnMeeting meeting={meeting} recorder={recorder} scroll={scroll} />
      )}
    </View>
  );
}

function OwnMeeting({
  meeting,
  recorder,
  scroll,
}: {
  meeting: Meeting;
  recorder: ReturnType<typeof useMeetingRecorder>;
  scroll: RefObject<ScrollViewInstance | null>;
}) {
  const busy = recorder.phase !== "idle";
  const recording = recorder.phase === "recording";
  const canRecord = meeting.status === "ready";
  const chunks = [...meeting.chunks].sort((a, b) => a.index - b.index);
  const failed = chunks.some((c) => c.status === "failed");

  return (
    <>
      <JoinCard meeting={meeting} />

      {canRecord || busy ? (
        <View style={styles.recorder}>
          <View style={styles.clockRow}>
            {recording && <View style={styles.dot} />}
            <Text style={styles.clock}>{clock(recorder.elapsedMs)}</Text>
          </View>
          <View style={styles.meter}>
            <View style={[styles.meterFill, { width: `${Math.round(recorder.level * 100)}%` }]} />
          </View>
          <Pressable
            onPress={recording ? recorder.stop : recorder.start}
            disabled={recorder.phase === "starting" || recorder.phase === "stopping"}
            style={[styles.button, recording ? styles.stop : styles.primary]}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, styles.primaryText]}>
              {recorder.phase === "starting"
                ? "Starting…"
                : recorder.phase === "stopping"
                  ? "Saving…"
                  : recording
                    ? "Stop meeting"
                    : "Start recording"}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {recorder.error && <Text style={[styles.note, styles.failed]}>{recorder.error}</Text>}
      <Text style={styles.note}>{statusLine(meeting, recording)}</Text>
      {failed && !busy && (
        <Pressable onPress={() => retryFailedChunks(meeting.id)} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Retry failed parts</Text>
        </Pressable>
      )}

      <Topics meeting={meeting} />
      <Published meeting={meeting} />

      <ScrollView
        ref={scroll}
        style={styles.transcript}
        contentContainerStyle={styles.transcriptContent}
        onContentSizeChange={() => recording && scroll.current?.scrollToEnd({ animated: true })}
      >
        {chunks.map((chunk) => (
          <ChunkText key={chunk.index} chunk={chunk} />
        ))}
        {recording && <Text style={[styles.text, styles.muted]}>Listening…</Text>}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 12, paddingHorizontal: 24, paddingTop: 64, paddingBottom: 24, backgroundColor: palette.surface },
  header: { gap: 6 },
  back: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  disabled: { opacity: 0.3 },
  title: { fontFamily: fonts.display, fontSize: 24, color: palette.ink },
  join: { gap: 8 },
  qrRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  qrCode: { padding: 8, borderRadius: 12, backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line },
  qrNote: { flex: 1, textAlign: "left" },
  personPill: { backgroundColor: palette.veil },
  personPillText: { color: palette.ink },
  qrLabel: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  recorder: { gap: 10, borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 16 },
  clockRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: RECORDING_RED },
  clock: { fontFamily: fonts.mono, fontSize: 32, color: palette.ink, fontVariant: ["tabular-nums"] },
  meter: { height: 6, borderRadius: 3, backgroundColor: palette.veil, overflow: "hidden" },
  meterFill: { height: 6, borderRadius: 3, backgroundColor: palette.accent },
  note: { fontFamily: fonts.body, fontSize: 13, color: palette.muted, textAlign: "center" },
  transcript: { flex: 1, borderTopWidth: 1, borderColor: palette.line },
  transcriptContent: { gap: 12, paddingVertical: 12 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: palette.ink },
  at: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  muted: { color: palette.muted },
  failed: { color: RECORDING_RED },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: palette.interestSoft },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.interest },
  topicsNote: { gap: 8 },
  button: { alignItems: "center", borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  primary: { backgroundColor: palette.ink, borderColor: palette.ink },
  stop: { backgroundColor: RECORDING_RED, borderColor: RECORDING_RED },
  primaryText: { color: palette.surface },
});
