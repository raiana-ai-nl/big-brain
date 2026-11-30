import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated from "react-native-reanimated";

import { RevealTitle } from "../RevealTitle";
import { useFadeSlide } from "../story-clock";
import { StoryNotice } from "../StoryNotice";
import type { StoryContentProps } from "../story-types";
import { fonts, palette } from "../theme";
import { CUE } from "./cues";
import { MatchCanvas } from "./MatchCanvas";
import { PushBanner } from "./PushBanner";

type Size = { width: number; height: number };

export function StoryThree({ time }: StoryContentProps) {
  const [size, setSize] = useState<Size | null>(null);
  const subtitle = useFadeSlide(time, CUE.subtitle);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <View style={styles.content}>
      <View style={styles.title}>
        <RevealTitle text="Agents find your matches" time={time} start={CUE.headline} />
      </View>
      <Animated.Text style={[styles.subtitle, subtitle]}>
        {"While you're at the event, Big Brain agents explore the graph and tell you who to meet, and where."}
      </Animated.Text>
      <View style={styles.stage} onLayout={onLayout}>
        {size && <MatchCanvas time={time} width={size.width} height={size.height} />}
        <PushBanner time={time} />
      </View>
      <StoryNotice
        time={time}
        enterAt={CUE.notice}
        secureAt={CUE.secure}
        strong="Agents only see IDs and links."
        body="Names stay off the Big Brain, even when you match."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  title: { marginTop: 18 },
  subtitle: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted, marginTop: 8 },
  stage: { flex: 1, marginTop: 12, marginBottom: 12 },
});
