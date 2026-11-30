import { Alert, Button, Text, View, StyleSheet } from "react-native";
import { importLinkedInPdf } from "../linkedin/import-pdf";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text>Big Brain</Text>
      {/* Test button until the real interface lands. */}
      <Button title="Upload PDF" onPress={onUploadPdf} />
    </View>
  );
}

async function onUploadPdf() {
  try {
    const profile = await importLinkedInPdf();
    if (!profile) return;
    Alert.alert(
      "Profile saved",
      `${profile.name}\n${profile.roles.length} roles · ${profile.studies.length} studies · ${profile.skills.length} skills`,
    );
  } catch (error) {
    Alert.alert("Upload failed", error instanceof Error ? error.message : String(error));
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
});
