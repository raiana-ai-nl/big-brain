import { StyleSheet, View } from "react-native";
import Animated, { type SharedValue } from "react-native-reanimated";

import { useFadeSlide } from "./story-clock";
import { fonts, palette } from "./theme";

type RevealTitleProps = {
  text: string;
  time: SharedValue<number>;
  start: number;
};

const WORD_STAGGER = 0.08;

function RevealWord({ word, time, start }: { word: string; time: SharedValue<number>; start: number }) {
  const style = useFadeSlide(time, start);
  return <Animated.Text style={[styles.word, style]}>{word} </Animated.Text>;
}

export function RevealTitle({ text, time, start }: RevealTitleProps) {
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel={text}>
      {text.split(" ").map((word, index) => (
        <RevealWord key={`${word}-${index}`} word={word} time={time} start={start + index * WORD_STAGGER} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap" },
  word: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.6, color: palette.ink },
});
