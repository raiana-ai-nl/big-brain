import { Link, Redirect, Stack } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { signOut } from "@/features/auth/sign-out";
import { fonts, palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";
import { useAuthSession } from "@/lib/useAuthSession";

const LOGIN_ROUTE = "/login";
const IMPORT_PDF_ROUTE = "/import-pdf";

export default function Home() {
  const fontsLoaded = useOnboardingFonts();
  const { user, isLoading } = useAuthSession();

  if (isLoading || !fontsLoaded) return <View style={styles.screen} />;
  if (!user) return <Redirect href={LOGIN_ROUTE} />;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={styles.title}>{`You're in, ${user.displayName ?? "friend"}`}</Text>
      <Text style={styles.note}>Signed in as {user.email}. The app itself comes next.</Text>
      <Link href={IMPORT_PDF_ROUTE} asChild>
        <Pressable style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Import LinkedIn PDF</Text>
        </Pressable>
      </Link>
      <Pressable onPress={signOut} style={styles.button} accessibilityRole="button">
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24, backgroundColor: palette.surface },
  title: { fontFamily: fonts.display, fontSize: 26, color: palette.ink, textAlign: "center" },
  note: { fontFamily: fonts.body, fontSize: 14, color: palette.muted, textAlign: "center" },
  button: { marginTop: 12, borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink },
});
