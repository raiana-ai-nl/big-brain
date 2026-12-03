import { Image, type ImageStyle, type StyleProp } from "react-native";

const MARK = require("../../../assets/images/braive-mark.png");

// The Braive logo: the hive brain, two halves joined by one green cell. Transparent, for light backgrounds.
export function BraiveMark({ size, style }: { size: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={MARK} style={[{ width: size, height: size }, style]} accessibilityRole="image" accessibilityLabel="Braive logo" />;
}
