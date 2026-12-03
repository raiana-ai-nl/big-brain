import { Stack } from "expo-router";
import { useEffect } from "react";

import { fetchJoinedMeetings, watchMeetingPushes } from "@/features/meeting/participation";
import { resumeTranscriptions } from "@/features/meeting/transcription-queue";
import { useAuthSession } from "@/lib/useAuthSession";

export default function RootLayout() {
  const { user } = useAuthSession();
  const uid = user?.uid;

  // Meetings whose transcription was cut off by the app closing carry on in the background, once
  // someone is signed in (Big Brain needs their ID token).
  useEffect(() => {
    if (!uid) return;
    try {
      resumeTranscriptions();
    } catch (error) {
      console.warn("Could not resume meeting transcriptions", error);
    }
  }, [uid]);

  // While signed in: meeting pushes (someone joined a meeting this phone organises, or a meeting this
  // person joined was shared). On sign-in, also fetch shared meetings whose push was missed.
  useEffect(() => {
    if (!uid) return;
    void fetchJoinedMeetings().catch((error: unknown) => console.warn("Could not fetch joined meetings", error));
    return watchMeetingPushes();
  }, [uid]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="more-matches" options={{ presentation: "modal" }} />
    </Stack>
  );
}
