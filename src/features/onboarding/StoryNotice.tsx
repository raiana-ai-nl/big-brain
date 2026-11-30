import { StyleSheet, Text } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { cue, useFadeSlide } from "./story-clock";
import { fonts, palette } from "./theme";

type StoryNoticeProps = {
  time: SharedValue<number>;
  enterAt: number;
  secureAt: number;
  strong: string;
  body: string;
};

const SECURE_FADE = 0.5;

export function StoryNotice({ time, enterAt, secureAt, strong, body }: StoryNoticeProps) {
  const enter = useFadeSlide(time, enterAt, 0.5, 6);
  const tone = useAnimatedStyle(() => {
    const secure = cue(time.value, secureAt, SECURE_FADE);
    return {
      backgroundColor: interpolateColor(secure, [0, 1], [palette.background, palette.accentSoft]),
      borderColor: interpolateColor(secure, [0, 1], [palette.line, palette.accent]),
    };
  });
  return (
    <Animated.View style={[styles.notice, enter, tone]}>
      <Text style={styles.text}>
        <Text style={styles.strong}>{strong} </Text>
        {body}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  notice: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.ink },
  strong: { fontFamily: fonts.bodySemibold },
});
