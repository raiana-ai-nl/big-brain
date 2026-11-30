import { Stack, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { palette } from "@/features/onboarding/theme";

const STORIES_ROUTE = "/";

export default function Login() {
  const router = useRouter();
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={styles.title}>Login</Text>
      <Text style={styles.note}>The login screen with the graph animation comes after the stories.</Text>
      <Pressable onPress={() => router.replace(STORIES_ROUTE)} style={styles.button} accessibilityRole="button">
        <Text style={styles.buttonText}>Watch the stories again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24, backgroundColor: palette.surface },
  title: { fontSize: 28, fontWeight: "600", color: palette.ink },
  note: { fontSize: 14, color: palette.muted, textAlign: "center" },
  button: { marginTop: 12, borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  buttonText: { fontSize: 14, color: palette.ink },
});
