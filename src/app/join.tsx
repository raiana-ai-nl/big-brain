import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { joinMeeting } from "@/features/meeting/participation";
import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";
import { useAuthSession } from "@/lib/useAuthSession";

type State = { kind: "joining" } | { kind: "joined" } | { kind: "failed"; message: string };

// Opened by a meeting's QR code: https://<Big Brain>/join/<meeting id> redirects to bigbrain://join?meeting=<id>.
// Joins the meeting as the signed-in person; the organiser's phone then shows them.
export default function Join() {
  useOnboardingFonts();
  const { meeting } = useLocalSearchParams<{ meeting?: string }>();
  const { user, isLoading } = useAuthSession();
  const [state, setState] = useState<State>({ kind: "joining" });
  const uid = user?.uid;

  useEffect(() => {
    if (!uid || !meeting) return;
    let active = true;
    joinMeeting(meeting)
      .then(() => active && setState({ kind: "joined" }))
      .catch((error: unknown) => active && setState({ kind: "failed", message: error instanceof Error ? error.message : String(error) }));
    return () => {
      active = false;
    };
  }, [uid, meeting]);

  let title: string;
  let body: string | null = null;
  if (!meeting) {
    title = "This link has no meeting";
    body = "Scan the meeting's QR code again.";
  } else if (isLoading) {
    title = "Joining the meeting…";
  } else if (!user) {
    title = "Sign in to join";
    body = "Sign in, then scan the meeting's QR code again.";
  } else if (state.kind === "joining") {
    title = "Joining the meeting…";
  } else if (state.kind === "joined") {
    title = "You joined the meeting";
    body = "The organiser can see you now. Once the meeting has been processed, it is shared with you.";
  } else {
    title = "Could not join the meeting";
    body = state.message;
  }
  const busy = !!meeting && (isLoading || (!!user && state.kind === "joining"));

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      {busy && <ActivityIndicator color={palette.ink} />}
      <Text style={styles.title}>{title}</Text>
      {body && <Text style={[styles.body, state.kind === "failed" && styles.failed]}>{body}</Text>}
      {!busy && (
        <Pressable
          onPress={() => router.replace(user ? "/home" : "/login")}
          style={styles.button}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{user ? "Go to Big Brain" : "Sign in"}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", gap: 16, paddingHorizontal: 32, backgroundColor: palette.surface },
  title: { fontFamily: fonts.display, fontSize: 24, color: palette.ink, textAlign: "center" },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: palette.muted, textAlign: "center" },
  failed: { color: "#d64545" },
  button: { alignSelf: "center", borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
});
