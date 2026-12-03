import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { markGraphChanged } from "@/features/braive/pending-sync";
import { announceMatchesChanged } from "@/features/home/match-updates";
import { fonts, palette } from "@/features/onboarding/theme";
import { bigBrain } from "@/lib/big-brain-api";

type Deleted = { nodesDeleted: number; relationshipsDeleted: number; nodesKept: number; devices: number; matches: number; meetups: number; meetings: number };

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Deletes everything Braive holds about you: your graph there, your matches and chats, your tables, your meetings and
// this phone's registration. Your graph on this phone, and the people you met by scanning codes, stay as they are.
export function DeleteMyData() {
  const [deleting, setDeleting] = useState(false);
  const [done, setDone] = useState<Deleted | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setDeleting(true);
    setError(null);
    try {
      setDone(await bigBrain<Deleted>("DELETE", "/me"));
      // Braive has nothing of this phone's graph any more, so the app shows it as not synced.
      markGraphChanged();
      // The matches and tables lists reload, and come back empty.
      announceMatchesChanged();
    } catch (failure) {
      setError(message(failure));
    } finally {
      setDeleting(false);
    }
  };

  const ask = () =>
    Alert.alert("Delete your data from Braive?", "Your graph, matches, chats, tables and meetings are removed from Braive. This cannot be undone. Your graph on this phone stays.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => void remove() },
    ]);

  return (
    <View style={styles.box}>
      <Text style={styles.lead}>Remove everything Braive holds about you. Your graph on this phone and the people you met by scanning codes are not touched.</Text>
      {done ? (
        <Text style={styles.done}>
          {`Deleted from Braive: ${done.nodesDeleted} parts of your graph, ${done.matches} ${done.matches === 1 ? "match" : "matches"} and your place at ${done.meetups} ${done.meetups === 1 ? "table" : "tables"}. Sync again whenever you want to take part again.`}
        </Text>
      ) : (
        <Pressable onPress={ask} disabled={deleting} style={({ pressed }) => [styles.button, pressed && styles.pressed, deleting && styles.busy]} accessibilityRole="button">
          {deleting ? <ActivityIndicator size="small" color={palette.school} /> : null}
          <Text style={styles.buttonText}>{deleting ? "Deleting…" : "Delete my data from Braive"}</Text>
        </Pressable>
      )}
      {error && <Text style={styles.error}>{`Nothing was deleted: ${error}`}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, padding: 14, gap: 10 },
  lead: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted },
  button: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", borderWidth: 1, borderColor: palette.school, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 16 },
  pressed: { opacity: 0.6 },
  busy: { opacity: 0.7 },
  buttonText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.school },
  done: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.ink },
  error: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.school },
});
