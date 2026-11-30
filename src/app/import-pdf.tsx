import { Stack } from "expo-router";
import { useState } from "react";
import { Alert, Button, Text, View, StyleSheet } from "react-native";
import { pickLinkedInProfile } from "../linkedin/import-pdf";
import { ProfileReview } from "../linkedin/ProfileReview";
import { saveProfile } from "../linkedin/profile-graph";
import type { Profile } from "../linkedin/types";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export default function ImportPdf() {
  // The profile read from the PDF, shown for review; nothing is stored until "Create graph".
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);

  async function onUploadPdf() {
    try {
      setProfile(await pickLinkedInProfile());
    } catch (error) {
      Alert.alert("Upload failed", message(error));
    }
  }

  async function onSave() {
    if (!profile) return;
    setSaving(true);
    try {
      await saveProfile(profile);
      setProfile(null);
      Alert.alert(
        "Graph created",
        `${profile.name}\n${profile.roles.length} roles · ${profile.studies.length} studies · ${profile.skills.length} skills`,
      );
    } catch (error) {
      Alert.alert("Could not create the graph", message(error));
    } finally {
      setSaving(false);
    }
  }

  if (profile) {
    return <ProfileReview profile={profile} saving={saving} onSave={onSave} onCancel={() => setProfile(null)} />;
  }
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Import LinkedIn PDF" }} />
      <Text>Big Brain</Text>
      {/* Test button until the real interface lands. */}
      <Button title="Upload PDF" onPress={onUploadPdf} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
});
