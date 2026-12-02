import { Canvas, Circle, Line, vec } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { mulberry32 } from "@/features/onboarding/brain/brain-shape";
import { palette } from "@/features/onboarding/theme";

export const AVATAR_COLORS = [palette.skill, palette.interest, palette.company, palette.school, palette.skill];
const SPOKE = 0.32;

function seedOf(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return hash;
}

// A small abstract graph standing in for the person, since matches never show who they are. The same match always draws the same shape.
export function AnonAvatar({ id, size = 44 }: { id: string; size?: number }) {
  const art = size * 0.77;
  const points = useMemo(() => {
    const random = mulberry32(seedOf(id));
    return AVATAR_COLORS.map((color, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / AVATAR_COLORS.length + random() * 0.5;
      return { x: art / 2 + Math.cos(angle) * art * SPOKE, y: art / 2 + Math.sin(angle) * art * SPOKE, color };
    });
  }, [id, art]);
  const centre = vec(art / 2, art / 2);
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.32 }]}>
      <Canvas style={{ width: art, height: art }}>
        {points.map((p, i) => (
          <Line key={`l${i}`} p1={centre} p2={vec(p.x, p.y)} color="#c3c8d3" strokeWidth={1} />
        ))}
        {points.map((p, i) => (
          <Circle key={`c${i}`} cx={p.x} cy={p.y} r={art * 0.076} color={p.color} />
        ))}
        <Circle c={centre} r={art * 0.135} color={palette.ink} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center" },
});
