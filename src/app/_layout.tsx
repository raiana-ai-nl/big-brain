import { Stack } from "expo-router";
import { useEffect } from "react";

import { watchMeetingPushes } from "@/features/meeting/participation";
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

  // While signed in: a push that someone joined a meeting this phone organises refreshes its participants.
  useEffect(() => {
    if (!uid) return;
    return watchMeetingPushes();
  }, [uid]);

  return <Stack screenOptions={{ title: "Big Brain" }} />;
}
