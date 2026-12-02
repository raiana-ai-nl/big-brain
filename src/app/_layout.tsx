import { Stack } from "expo-router";
import { useEffect } from "react";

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

  return <Stack screenOptions={{ title: "Big Brain" }} />;
}
