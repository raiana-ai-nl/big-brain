import { StyleSheet, Text, View } from "react-native";

import type { StoryContentProps } from "./story-types";
import { fonts, palette } from "./theme";

export function placeholderStory(title: string) {
  return function PlaceholderContent(_: StoryContentProps) {
    return (
      <View style={styles.box}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.note}>Animation coming next. Tap right to continue.</Text>
      </View>
    );
  };
}

const styles = StyleSheet.create({
  box: { flex: 1, justifyContent: "center", gap: 8 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: palette.ink },
  note: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
});
