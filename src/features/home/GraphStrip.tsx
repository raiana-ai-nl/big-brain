import { Canvas, Circle, Line, vec } from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

import type { DashboardGraph, NodeKind } from "@/features/dashboard/load-graph";
import { KIND_COLORS } from "@/features/dashboard/ProfileGraph";
import { mulberry32 } from "@/features/onboarding/brain/brain-shape";
import { fonts, palette } from "@/features/onboarding/theme";

const STRIP_HEIGHT = 120;
const TINT = "#f1f3f7";
const LABELS: Partial<Record<NodeKind, [string, string]>> = {
  company: ["company", "companies"],
  school: ["school", "schools"],
  skill: ["skill", "skills"],
  interest: ["topic", "topics"],
};

function counts(graph: DashboardGraph): string[] {
  return (Object.keys(LABELS) as NodeKind[])
    .map((kind) => {
      const n = graph.nodes.filter((node) => node.kind === kind).length;
      const [one, many] = LABELS[kind]!;
      return n > 0 ? `${n} ${n === 1 ? one : many}` : null;
    })
    .filter((line): line is string => line !== null);
}

// A wide, flat preview of your own graph with its counts. Tapping it opens Me.
export function GraphStrip({ graph, onOpen }: { graph: DashboardGraph; onOpen: () => void }) {
  const [width, setWidth] = useState(0);
  const others = graph.nodes.slice(1);
  const points = useMemo(() => {
    const random = mulberry32(11);
    const cx = width / 2;
    const cy = STRIP_HEIGHT / 2;
    return others.map((node, i) => {
      const angle = (2 * Math.PI * i) / Math.max(1, others.length);
      return { x: cx + Math.cos(angle) * (width * 0.2 + random() * width * 0.24), y: cy + Math.sin(angle) * (22 + random() * 28), color: KIND_COLORS[node.kind] };
    });
  }, [others, width]);
  const lines = counts(graph);
  const half = Math.ceil(lines.length / 2);
  const centre = vec(width / 2, STRIP_HEIGHT / 2);

  return (
    <Pressable style={styles.strip} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Your graph, ${graph.nodes.length} nodes`}>
      <View style={styles.canvas} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <Canvas style={StyleSheet.absoluteFill}>
            {points.map((p, i) => (
              <Line key={`l${i}`} p1={centre} p2={vec(p.x, p.y)} color="#cdd2dc" strokeWidth={0.9} />
            ))}
            {points.map((p, i) => (
              <Circle key={`c${i}`} cx={p.x} cy={p.y} r={4.2} color={p.color} />
            ))}
            <Circle c={centre} r={11} color={TINT} />
            <Circle c={centre} r={9} color={palette.person} />
          </Canvas>
        )}
      </View>
      <View style={styles.foot}>
        <Text style={styles.big}>{`${graph.nodes.length} nodes`}</Text>
        <Text style={styles.small}>{`${lines.slice(0, half).join(" · ")}\n${lines.slice(half).join(" · ")}`}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { marginHorizontal: 22, borderRadius: 20, backgroundColor: TINT, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14 },
  canvas: { height: STRIP_HEIGHT },
  foot: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  big: { fontFamily: fonts.display, fontSize: 28, color: palette.ink, letterSpacing: -0.5 },
  small: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: palette.muted, textAlign: "right" },
});
