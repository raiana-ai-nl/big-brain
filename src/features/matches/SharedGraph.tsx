import { Canvas, Circle, DashPathEffect, Line, RoundedRect, Text as SkiaText, useFont, vec } from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

import type { DashboardGraph } from "@/features/dashboard/load-graph";
import { KIND_COLORS } from "@/features/dashboard/ProfileGraph";
import type { Match } from "@/features/home/useMatches";
import { fonts, palette } from "@/features/onboarding/theme";

const HEIGHT = 210;
const SIDE_NODES = 6;
const HIDDEN_NODES = 5;
const PERSON_RADIUS = 15;
const NODE_RADIUS = 5;
const SHARED_RADIUS = 6.5;
const HIDDEN_COLOR = "#c3c8d3";
const SEMIBOLD_FONT = require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf");

type Point = { x: number; y: number; color: string };

function fan(centreX: number, centreY: number, colors: string[], towardsRight: boolean): Point[] {
  return colors.map((color, i) => {
    const spread = colors.length > 1 ? i / (colors.length - 1) : 0.5;
    const angle = (towardsRight ? Math.PI : 0) + (spread - 0.5) * Math.PI * 1.1;
    return { x: centreX - Math.cos(angle) * 40, y: centreY + Math.sin(angle) * 70, color };
  });
}

// A mix of kinds from your own graph, so your side shows companies, schools, skills and topics, not just the first few nodes.
export function mixedColors(graph: DashboardGraph, count: number): string[] {
  const byKind = new Map<string, string[]>();
  graph.nodes.slice(1).forEach((node) => {
    const list = byKind.get(node.kind) ?? [];
    list.push(KIND_COLORS[node.kind]);
    byKind.set(node.kind, list);
  });
  const lists = [...byKind.values()];
  const mixed: string[] = [];
  for (let round = 0; mixed.length < count && lists.some((list) => list.length > round); round++) {
    lists.forEach((list) => {
      if (round < list.length && mixed.length < count) mixed.push(list[round]);
    });
  }
  return mixed;
}

function sharedColors(match: Match): string[] {
  return [
    ...match.sharedSkills.map(() => palette.skill),
    ...match.sharedInterests.map(() => palette.interest),
    ...match.sharedLanguages.map(() => palette.interest),
  ];
}

// Your graph on the left, theirs on the right, joined in the middle by what you share. Their side stays grey until you both said yes.
export function SharedGraph({ match, mine }: { match: Match; mine: DashboardGraph }) {
  const [width, setWidth] = useState(0);
  const font = useFont(SEMIBOLD_FONT, 13);
  const revealed = match.status === "ACCEPTED" && match.person !== null;
  const shared = sharedColors(match);

  const layout = useMemo(() => {
    if (width === 0) return null;
    const me = { x: width * 0.15, y: HEIGHT / 2 };
    const them = { x: width * 0.85, y: HEIGHT / 2 };
    const middle = width / 2;
    const top = 30;
    const step = shared.length > 1 ? (HEIGHT - 2 * top) / (shared.length - 1) : 0;
    const sharedPoints = shared.map((color, i) => ({ x: middle, y: shared.length > 1 ? top + i * step : HEIGHT / 2, color }));
    const myColors = mixedColors(mine, SIDE_NODES);
    const theirColors = revealed
      ? [...(match.person?.skills ?? []).map(() => palette.skill), ...(match.person?.interests ?? []).map(() => palette.interest)].slice(0, SIDE_NODES)
      : Array.from({ length: HIDDEN_NODES }, () => HIDDEN_COLOR);
    return { me, them, middle, sharedPoints, mine: fan(me.x, me.y, myColors, false), theirs: fan(them.x, them.y, theirColors, true) };
  }, [width, shared, mine, revealed, match.person]);

  const myInitial = mine.nodes[0]?.title.trim().charAt(0).toUpperCase() || "?";
  const theirInitial = revealed ? match.person?.name?.trim().charAt(0).toUpperCase() || "?" : "?";
  const initialWidth = (text: string) => (font ? font.measureText(text).width : 0);

  return (
    <View style={styles.box}>
      <View style={styles.canvas} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {layout && (
          <Canvas style={StyleSheet.absoluteFill}>
            <RoundedRect x={layout.middle - 20} y={14} width={40} height={HEIGHT - 28} r={20} color="rgba(18,160,124,0.08)" />
            <RoundedRect x={layout.middle - 20} y={14} width={40} height={HEIGHT - 28} r={20} style="stroke" strokeWidth={1} color="rgba(18,160,124,0.35)">
              <DashPathEffect intervals={[3, 3]} />
            </RoundedRect>
            {layout.mine.map((p, i) => (
              <Line key={`ml${i}`} p1={vec(layout.me.x, layout.me.y)} p2={vec(p.x, p.y)} color="#d6dae2" strokeWidth={1} />
            ))}
            {layout.theirs.map((p, i) => (
              <Line key={`tl${i}`} p1={vec(layout.them.x, layout.them.y)} p2={vec(p.x, p.y)} color="#d6dae2" strokeWidth={1} />
            ))}
            {layout.sharedPoints.map((p, i) => (
              <Line key={`sm${i}`} p1={vec(layout.me.x, layout.me.y)} p2={vec(p.x, p.y)} color="#9fb4ea" strokeWidth={1.2} />
            ))}
            {layout.sharedPoints.map((p, i) => (
              <Line key={`st${i}`} p1={vec(layout.them.x, layout.them.y)} p2={vec(p.x, p.y)} color={revealed ? "#9fb4ea" : HIDDEN_COLOR} strokeWidth={1.2} />
            ))}
            {[...layout.mine, ...layout.theirs].map((p, i) => (
              <Circle key={`n${i}`} cx={p.x} cy={p.y} r={NODE_RADIUS} color={p.color} />
            ))}
            {layout.sharedPoints.map((p, i) => (
              <Circle key={`sw${i}`} cx={p.x} cy={p.y} r={SHARED_RADIUS + 2} color="#ffffff" />
            ))}
            {layout.sharedPoints.map((p, i) => (
              <Circle key={`s${i}`} cx={p.x} cy={p.y} r={SHARED_RADIUS} color={p.color} />
            ))}
            <Circle cx={layout.me.x} cy={layout.me.y} r={PERSON_RADIUS} color={palette.person} />
            <Circle cx={layout.them.x} cy={layout.them.y} r={PERSON_RADIUS} color={revealed ? palette.inkSoft : "#9aa1ae"} />
            {font && <SkiaText x={layout.me.x - initialWidth(myInitial) / 2} y={layout.me.y + 4.6} text={myInitial} font={font} color="#ffffff" />}
            {font && <SkiaText x={layout.them.x - initialWidth(theirInitial) / 2} y={layout.them.y + 4.6} text={theirInitial} font={font} color="#ffffff" />}
          </Canvas>
        )}
      </View>
      <View style={styles.legend}>
        <Text style={styles.legendText}>you</Text>
        <Text style={styles.legendText}>{`${shared.length} shared`}</Text>
        <Text style={styles.legendText}>{revealed ? (match.person?.name?.split(/\s+/)[0] ?? "them") : "them"}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#f1f3f7", borderRadius: 22, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10 },
  canvas: { height: HEIGHT },
  legend: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 },
  legendText: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
});
