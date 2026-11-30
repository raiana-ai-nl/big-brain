import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { palette } from "./theme";

type StoryBarsProps = {
  count: number;
  activeIndex: number;
  time: SharedValue<number>;
  lengthSeconds: number;
};

const FULL = "100%";
const EMPTY = "0%";

export function StoryBars({ count, activeIndex, time, lengthSeconds }: StoryBarsProps) {
  const activeFill = useAnimatedStyle(() => ({
    width: `${Math.min(100, (time.value / lengthSeconds) * 100)}%`,
  }));

  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.track}>
          {index === activeIndex ? (
            <Animated.View style={[styles.fill, activeFill]} />
          ) : (
            <View style={[styles.fill, { width: index < activeIndex ? FULL : EMPTY }]} />
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 4 },
  track: { flex: 1, height: 3, borderRadius: 2, backgroundColor: palette.line, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: palette.ink },
});
