import { Canvas, Circle, Line, Text as SkiaText, useFont, vec } from "@shopify/react-native-skia";
import { View } from "react-native";

import { palette } from "@/features/onboarding/theme";

const WIDTH = 230;
const HEIGHT = 62;
const PERSON_RADIUS = 14;
const SHARED_RADIUS = 4.6;
const SATELLITE_RADIUS = 2.8;
const MAX_SHARED = 7;
const SHARED_FROM_X = 80;
const SHARED_TO_X = 150;
const TOP_Y = 13;
const BOTTOM_Y = 49;
const ME = { x: 22, y: HEIGHT / 2 };
const THEM = { x: WIDTH - 22, y: HEIGHT / 2 };
const MY_SATELLITES = [vec(3, 13), vec(5, 50)];
const THEIR_SATELLITES = [vec(WIDTH - 3, 13), vec(WIDTH - 5, 50)];
const SPOKE_COLOR = "#d6dae2";
const LINK_COLOR = "#9fb4ea";
const SEMIBOLD_FONT = require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf");

type Props = { shared: string[]; mine: string[]; theirs: string[]; myInitial: string; theirInitial: string };

function sharedPoint(index: number, count: number) {
  if (count === 1) return vec(WIDTH / 2, HEIGHT / 2);
  const x = SHARED_FROM_X + ((SHARED_TO_X - SHARED_FROM_X) * index) / (count - 1);
  return vec(x, index % 2 === 0 ? TOP_Y : BOTTOM_Y);
}

// You on the left and your match on the right, linked through every node you share.
export function ConnectionGraph({ shared, mine, theirs, myInitial, theirInitial }: Props) {
  const font = useFont(SEMIBOLD_FONT, 12);
  const colors = shared.slice(0, MAX_SHARED);
  const points = colors.map((color, i) => ({ color, at: sharedPoint(i, colors.length) }));
  const centred = (text: string, x: number) => x - (font ? font.measureText(text).width / 2 : 0);
  const satellites = [
    ...MY_SATELLITES.map((at, i) => ({ from: ME, at, color: mine[i] })),
    ...THEIR_SATELLITES.map((at, i) => ({ from: THEM, at, color: theirs[i] })),
  ].filter((satellite) => satellite.color);

  return (
    <View accessible accessibilityLabel={`You and your match, linked by ${shared.length} things you share`}>
      <Canvas style={{ width: WIDTH, height: HEIGHT }}>
        {satellites.map(({ from, at }, i) => (
          <Line key={`sl${i}`} p1={vec(from.x, from.y)} p2={at} color={SPOKE_COLOR} strokeWidth={1} />
        ))}
        {points.map(({ at }, i) => (
          <Line key={`ml${i}`} p1={vec(ME.x, ME.y)} p2={at} color={LINK_COLOR} strokeWidth={1.1} />
        ))}
        {points.map(({ at }, i) => (
          <Line key={`tl${i}`} p1={vec(THEM.x, THEM.y)} p2={at} color={LINK_COLOR} strokeWidth={1.1} />
        ))}
        {satellites.map(({ at, color }, i) => (
          <Circle key={`s${i}`} c={at} r={SATELLITE_RADIUS} color={color} />
        ))}
        {points.map(({ at }, i) => (
          <Circle key={`h${i}`} c={at} r={SHARED_RADIUS + 1.6} color="#ffffff" />
        ))}
        {points.map(({ at, color }, i) => (
          <Circle key={`p${i}`} c={at} r={SHARED_RADIUS} color={color} />
        ))}
        <Circle cx={ME.x} cy={ME.y} r={PERSON_RADIUS} color={palette.person} />
        <Circle cx={THEM.x} cy={THEM.y} r={PERSON_RADIUS} color={palette.inkSoft} />
        {font && <SkiaText x={centred(myInitial, ME.x)} y={ME.y + 4.3} text={myInitial} font={font} color="#ffffff" />}
        {font && <SkiaText x={centred(theirInitial, THEM.x)} y={THEM.y + 4.3} text={theirInitial} font={font} color="#ffffff" />}
      </Canvas>
    </View>
  );
}
