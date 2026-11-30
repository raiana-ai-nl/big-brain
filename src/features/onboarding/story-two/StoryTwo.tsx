import { useMemo, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { RevealTitle } from "../RevealTitle";
import { cue } from "../story-clock";
import { StoryNotice } from "../StoryNotice";
import type { StoryContentProps } from "../story-types";
import { fonts, palette } from "../theme";
import { BrainCanvas } from "./BrainCanvas";
import { CUE } from "./cues";
import { InvitePhone } from "./InvitePhone";
import { brainFrame, chipTop, type StageSize } from "./layout";

function JoinedChip({ time, top }: StoryContentProps & { top: number }) {
  const style = useAnimatedStyle(() => {
    const progress = cue(time.value, CUE.merge + 0.3, 0.5);
    return { opacity: progress, transform: [{ translateY: 8 * (1 - progress) }] };
  });
  return (
    <Animated.View style={[styles.chip, { top }, style]}>
      <View style={styles.chipDot} />
      <Text style={styles.chipText}>u_7f3a9c joined the Big Brain</Text>
    </Animated.View>
  );
}

export function StoryTwo({ time }: StoryContentProps) {
  const [stage, setStage] = useState<StageSize | null>(null);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStage({ width, height });
  };
  const chip = useMemo(() => (stage ? chipTop(brainFrame(stage)) : 0), [stage]);

  return (
    <View style={styles.content}>
      <View style={styles.title}>
        <RevealTitle text="Join the Big Brain" time={time} start={CUE.headline} />
      </View>
      <View style={styles.stage} onLayout={onLayout}>
        {stage && <BrainCanvas time={time} stage={stage} />}
        {stage && <JoinedChip time={time} top={chip} />}
        <InvitePhone time={time} />
      </View>
      <StoryNotice
        time={time}
        enterAt={CUE.notice}
        secureAt={CUE.secure}
        strong="No names in the Big Brain."
        body="You join as an anonymous ID, like u_7f3a9c."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  title: { marginTop: 18 },
  stage: { flex: 1, marginTop: 8, marginBottom: 12 },
  chip: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    shadowColor: palette.ink,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  chipDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.person },
  chipText: { fontFamily: fonts.mono, fontSize: 11, color: palette.ink },
});
