import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated from "react-native-reanimated";

import { RevealTitle } from "../RevealTitle";
import { useFadeSlide } from "../story-clock";
import type { StoryContentProps } from "../story-types";
import { fonts, palette } from "../theme";
import { StoryNotice } from "../StoryNotice";
import { ConnectOptions } from "./BottomPanel";
import { CUE } from "./cues";
import { GraphStage } from "./GraphStage";
import { DevicePill, ProfileCard, StayMessage } from "./StageOverlays";

type Size = { width: number; height: number };

function useLayoutSize() {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };
  return { size, onLayout };
}

export function StoryOne({ time }: StoryContentProps) {
  const { size, onLayout } = useLayoutSize();
  const subtitle = useFadeSlide(time, CUE.subtitle);

  return (
    <View style={styles.content}>
      <View style={styles.title}>
        <RevealTitle text="Create your personal graph" time={time} start={CUE.headline} />
      </View>
      <Animated.Text style={[styles.subtitle, subtitle]}>
        Connect LinkedIn or fill in a short form. We turn it into a graph of who you are and what you know.
      </Animated.Text>
      <View style={styles.stage} onLayout={onLayout}>
        <GraphStage time={time} width={size.width} height={size.height} />
        <ProfileCard time={time} />
        <DevicePill time={time} />
        <StayMessage time={time} />
      </View>
      <StoryNotice
        time={time}
        enterAt={CUE.notice}
        secureAt={CUE.secure}
        strong="Stays on your phone."
        body="Nothing goes to the cloud without your OK."
      />
      <ConnectOptions time={time} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  title: { marginTop: 18 },
  subtitle: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted, marginTop: 8 },
  stage: { flex: 1, marginTop: 6, marginBottom: 10 },
});
