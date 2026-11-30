import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StoryBars } from "./StoryBars";
import { useStoryClock } from "./story-clock";
import type { Story } from "./story-types";
import { fonts, palette } from "./theme";

type StoryPlayerProps = {
  story: Story;
  index: number;
  count: number;
  onNext: () => void;
  onPrevious: () => void;
  onSkip: () => void;
};

export function StoryPlayer({ story, index, count, onNext, onPrevious, onSkip }: StoryPlayerProps) {
  const insets = useSafeAreaInsets();
  const time = useStoryClock(story.durationSeconds, onNext);
  const { Content } = story;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <StoryBars count={count} activeIndex={index} time={time} lengthSeconds={story.durationSeconds} />
      <View style={styles.head}>
        <Text style={styles.step}>{story.step}</Text>
        <Pressable onPress={onSkip} style={styles.skip} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        <Content time={time} />
        <View style={styles.tapZones}>
          <Pressable style={styles.previous} onPress={onPrevious} accessibilityLabel="Previous story" />
          <Pressable style={styles.next} onPress={onNext} accessibilityLabel="Next story" />
        </View>
      </View>
    </View>
  );
}

const PREVIOUS_SHARE = 3;
const NEXT_SHARE = 7;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface, paddingHorizontal: 24 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  step: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.8, color: palette.muted },
  skip: { borderWidth: 1, borderColor: palette.line, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5 },
  skipText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.ink },
  body: { flex: 1 },
  tapZones: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, flexDirection: "row" },
  previous: { flex: PREVIOUS_SHARE },
  next: { flex: NEXT_SHARE },
});
