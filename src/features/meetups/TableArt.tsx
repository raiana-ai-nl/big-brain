import { Canvas, Circle, Line, vec } from "@shopify/react-native-skia";
import { View } from "react-native";

import { palette } from "@/features/onboarding/theme";

const MAX_SEATS = 8;
const SEAT_COLORS = [palette.interest, palette.company, palette.school, palette.skill];
const LINK_COLOR = "#9fb4ea";

// A round table from above, drawn as a little graph: one node per person going (you in blue), the shared skill in the middle.
export function TableArt({ size, people }: { size: number; people: number }) {
  const seats = Math.max(1, Math.min(MAX_SEATS, people));
  const centre = size / 2;
  const table = size * 0.2;
  const seat = size * 0.06;
  const orbit = table + seat * 2.2;
  const points = Array.from({ length: seats }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / seats;
    return vec(centre + Math.cos(angle) * orbit, centre + Math.sin(angle) * orbit);
  });

  return (
    <View accessible accessibilityLabel={`A table with ${people} ${people === 1 ? "person" : "people"} going`}>
      <Canvas style={{ width: size, height: size }}>
        <Circle cx={centre} cy={centre} r={table} color="#ffffff" />
        <Circle cx={centre} cy={centre} r={table} color={palette.line} style="stroke" strokeWidth={1} />
        {points.map((p, i) => (
          <Line key={`l${i}`} p1={vec(centre, centre)} p2={p} color={LINK_COLOR} strokeWidth={1} />
        ))}
        {points.map((p, i) => (
          <Circle key={`s${i}`} c={p} r={i === 0 ? seat * 1.25 : seat} color={i === 0 ? palette.person : SEAT_COLORS[(i - 1) % SEAT_COLORS.length]} />
        ))}
        <Circle cx={centre} cy={centre} r={table * 0.36} color={palette.skill} />
        <Circle cx={centre} cy={centre} r={table * 0.18} color="#ffffff" />
      </Canvas>
    </View>
  );
}
