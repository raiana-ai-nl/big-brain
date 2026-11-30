import { Canvas, Circle, Group, Line, Text as SkiaText, useFont, vec, type SkFont } from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import { StyleSheet } from "react-native";
import { Easing, useDerivedValue, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

import { palette } from "@/features/onboarding/theme";
import type { Profile, ProfileExtras } from "@/linkedin/types";

type Size = { width: number; height: number };
type GraphNode = { label: string; color: string };
type Placed = GraphNode & { x: number; y: number };

const LABEL_FONT = require("@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf");
const INITIAL_FONT = require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf");
const MAX_PER_KIND = { companies: 3, schools: 2, skills: 3, interests: 3 } as const;
const MAX_LABEL = 16;
const PERSON_RADIUS = 18;
const NODE_RADIUS = 7;
const REVEAL_MS = 1800;
const NODE_DELAY = 0.08;
const NODE_POP = 0.25;
const EASE_POP = Easing.out(Easing.back(1.6));

function unique(items: (string | null)[]): string[] {
  return [...new Set(items.filter((item): item is string => Boolean(item)))];
}

function shorten(label: string): string {
  return label.length > MAX_LABEL ? `${label.slice(0, MAX_LABEL - 1)}…` : label;
}

export function graphNodes(profile: Profile, extras: ProfileExtras): GraphNode[] {
  const companies = unique(profile.roles.map((r) => r.company)).slice(0, MAX_PER_KIND.companies);
  const schools = unique(profile.studies.map((s) => s.school)).slice(0, MAX_PER_KIND.schools);
  return [
    ...companies.map((label) => ({ label, color: palette.company })),
    ...profile.skills.slice(0, MAX_PER_KIND.skills).map((label) => ({ label, color: palette.skill })),
    ...schools.map((label) => ({ label, color: palette.school })),
    ...extras.interests.slice(0, MAX_PER_KIND.interests).map((label) => ({ label, color: palette.interest })),
  ];
}

function place(nodes: GraphNode[], size: Size): Placed[] {
  const radius = Math.min(size.width, size.height) * 0.36;
  const centre = { x: size.width / 2, y: size.height / 2 };
  return nodes.map((node, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, nodes.length);
    return { ...node, x: centre.x + Math.cos(angle) * radius, y: centre.y + Math.sin(angle) * radius };
  });
}

function popAt(progress: number, index: number): number {
  "worklet";
  const start = 0.15 + index * NODE_DELAY;
  const raw = Math.min(1, Math.max(0, (progress - start) / NODE_POP));
  return EASE_POP(raw);
}

function Spoke({ node, index, centre, progress }: { node: Placed; index: number; centre: Placed; progress: SharedValue<number> }) {
  const end = useDerivedValue(() => {
    const t = Math.min(1, popAt(progress.value, index));
    return vec(centre.x + (node.x - centre.x) * t, centre.y + (node.y - centre.y) * t);
  });
  return <Line p1={vec(centre.x, centre.y)} p2={end} strokeWidth={1.4} color={palette.ink} opacity={0.25} />;
}

function Node({ node, index, font, progress }: { node: Placed; index: number; font: SkFont | null; progress: SharedValue<number> }) {
  const transform = useDerivedValue(() => [{ scale: popAt(progress.value, index) }]);
  const label = shorten(node.label);
  const width = font ? font.measureText(label).width : 0;
  return (
    <Group transform={transform} origin={vec(node.x, node.y)}>
      <Circle cx={node.x} cy={node.y} r={NODE_RADIUS} color={node.color} />
      <Circle cx={node.x} cy={node.y} r={NODE_RADIUS} color={palette.surface} style="stroke" strokeWidth={2} />
      {font && <SkiaText x={node.x - width / 2} y={node.y + NODE_RADIUS + 14} text={label} font={font} color={palette.ink} />}
    </Group>
  );
}

export function ProfileGraph({ profile, extras, size }: { profile: Profile; extras: ProfileExtras; size: Size }) {
  const labelFont = useFont(LABEL_FONT, 10);
  const initialFont = useFont(INITIAL_FONT, 15);
  const progress = useSharedValue(0);
  const nodes = useMemo(() => place(graphNodes(profile, extras), size), [profile, extras, size]);
  const centre: Placed = { label: profile.name ?? "", color: palette.person, x: size.width / 2, y: size.height / 2 };
  const initial = (profile.name ?? "?").charAt(0).toUpperCase();
  const initialWidth = initialFont ? initialFont.measureText(initial).width : 0;
  const personScale = useDerivedValue(() => [{ scale: EASE_POP(Math.min(1, progress.value / 0.15)) }]);

  useEffect(() => {
    progress.set(withTiming(1, { duration: REVEAL_MS, easing: Easing.linear }));
  }, [progress]);

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {nodes.map((node, i) => (
        <Spoke key={`spoke-${node.label}`} node={node} index={i} centre={centre} progress={progress} />
      ))}
      {nodes.map((node, i) => (
        <Node key={`node-${node.label}`} node={node} index={i} font={labelFont} progress={progress} />
      ))}
      <Group transform={personScale} origin={vec(centre.x, centre.y)}>
        <Circle cx={centre.x} cy={centre.y} r={PERSON_RADIUS} color={palette.person} />
        <Circle cx={centre.x} cy={centre.y} r={PERSON_RADIUS} color={palette.surface} style="stroke" strokeWidth={2.5} />
        {initialFont && <SkiaText x={centre.x - initialWidth / 2} y={centre.y + 5} text={initial} font={initialFont} color={palette.surface} />}
      </Group>
    </Canvas>
  );
}
