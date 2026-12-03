import { StyleSheet, Text } from "react-native";
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { fonts } from "@/features/onboarding/theme";

import type { ConnectionSummary, GraphFacts } from "./connection-summary";
import { DOTS, LOGO_SIZE, MIDDLE, type DotKind } from "./hive-cells";

type Tag = { x: number; y: number; text: string; kind: DotKind; above: boolean };

const TAGS_PER_SIDE = 3;
const TAG_WIDTH = 150;
const TAG_GAP = 21;
const TAG_HEIGHT = 20;
const MAX_CHARS = 20;
const STAGGER = 0.08;
const KINDS: { kind: DotKind; from: keyof GraphFacts }[] = [
  { kind: "interest", from: "interests" },
  { kind: "company", from: "companies" },
  { kind: "school", from: "schools" },
];
const TONE: Record<DotKind, { bg: string; fg: string }> = {
  interest: { bg: "#ece6f8", fg: "#7b5cc4" },
  company: { bg: "#fbeedd", fg: "#a8631a" },
  school: { bg: "#f7e3ec", fg: "#a8365f" },
  person: { bg: "#e4ecfb", fg: "#3f6fdc" },
};

const short = (text: string) => (text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS - 1)}…` : text);

// Names for the logo's coloured dots: on your half your interests, companies and schools, on theirs theirs.
function tagsFor(summary: ConnectionSummary, scale: number): Tag[] {
  const side = (facts: GraphFacts, left: boolean): Tag[] => {
    const dots = DOTS.filter((d) => (d.x < MIDDLE.x) === left);
    const tags: Tag[] = [];
    for (const { kind, from } of KINDS) {
      const names = [...facts[from]];
      for (const dot of dots.filter((d) => d.kind === kind)) {
        const name = names.shift();
        if (!name || tags.length >= TAGS_PER_SIDE) break;
        tags.push({ x: dot.x * scale, y: dot.y * scale, text: short(name), kind, above: dot.y < MIDDLE.y * 0.5 });
      }
    }
    return tags;
  };
  return [...side(summary.mine, true), ...side(summary.theirs, false)];
}

function HiveTag({ tag, index, reveal }: { tag: Tag; index: number; reveal: SharedValue<number> }) {
  const start = 0.4 + index * STAGGER;
  const fade = useAnimatedStyle(() => {
    const p = interpolate(reveal.get(), [start, Math.min(1, start + 0.3)], [0, 1], "clamp");
    return { opacity: p, transform: [{ translateY: (1 - p) * 5 }] };
  });
  const top = tag.above ? tag.y - TAG_GAP - TAG_HEIGHT / 2 : tag.y + TAG_GAP - TAG_HEIGHT / 2;
  const tone = TONE[tag.kind];
  return (
    <Animated.View pointerEvents="none" style={[styles.slot, { left: tag.x - TAG_WIDTH / 2, top }, fade]}>
      <Text style={[styles.tag, { backgroundColor: tone.bg, color: tone.fg }]} numberOfLines={1}>
        {tag.text}
      </Text>
    </Animated.View>
  );
}

// The tags appear one after another once the hive is whole.
export function HiveTags({ size, summary, reveal }: { size: number; summary: ConnectionSummary; reveal: SharedValue<number> }) {
  const tags = tagsFor(summary, size / LOGO_SIZE);
  return (
    <>
      {tags.map((tag, i) => (
        <HiveTag key={`${tag.kind}:${tag.text}:${i}`} tag={tag} index={i} reveal={reveal} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  slot: { position: "absolute", width: TAG_WIDTH, height: TAG_HEIGHT, alignItems: "center" },
  tag: { fontFamily: fonts.bodySemibold, fontSize: 10.5, lineHeight: TAG_HEIGHT, paddingHorizontal: 8, borderRadius: 10, overflow: "hidden" },
});
