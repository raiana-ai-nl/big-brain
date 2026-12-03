import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { DashboardGraph } from "@/features/dashboard/load-graph";
import type { BigBrainEvent } from "@/features/home/events";
import { Icon, type IconName } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

import type { CloudWord, StatusCounters } from "./event-status";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" });
const LONG_DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const CLOCK_TICK_MS = 15_000;
const MIN_CHIP_SIZE = 11.5;
const CHIP_SIZE_RANGE = 4;

export const eventDay = (event: BigBrainEvent) => LONG_DAY.format(new Date(event.startsAt));
export const eventTime = (event: BigBrainEvent) => TIME.format(new Date(event.startsAt));
export const opensOn = (event: BigBrainEvent) => `opens ${DAY.format(new Date(event.startsAt))} ${MONTH.format(new Date(event.startsAt))}`;

// The phone's clock, for "Live · 10:42", updated a few times a minute.
export function useClockText(): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return TIME.format(now);
}

// Your own skills and interests as the network's keys, so the lines from "you" go to the ones the room shares with you.
export function myInterestKeys(graph: DashboardGraph | null | undefined): string[] {
  if (!graph) return [];
  return graph.nodes.flatMap((n) => (n.kind === "skill" ? [`skill:${n.title}`] : n.kind === "interest" ? [`topic:${n.title}`] : []));
}

export function DateChip({ event, place }: { event: BigBrainEvent; place: "top" | "bottom" }) {
  const date = new Date(event.startsAt);
  return (
    <View style={[styles.dateChip, place === "top" ? styles.atTop : styles.atBottom]}>
      <Text style={styles.dateDay}>{DAY.format(date)}</Text>
      <Text style={styles.dateMonth}>{MONTH.format(date).toUpperCase()}</Text>
    </View>
  );
}

export function LivePill({ dark = true }: { dark?: boolean }) {
  const clock = useClockText();
  return (
    <View style={[styles.live, dark ? styles.liveDark : styles.liveLight]}>
      <View style={styles.liveDot} />
      <Text style={[styles.liveText, !dark && styles.liveTextLight]}>{`Live · ${clock}`}</Text>
    </View>
  );
}

const COUNTERS: { key: keyof StatusCounters; label: string; short: string; icon: IconName; color: string }[] = [
  { key: "people", label: "People here", short: "here", icon: "people", color: palette.person },
  { key: "meetings", label: "Meetings held", short: "meetings", icon: "meetings", color: palette.company },
  { key: "topicsDiscussed", label: "Topics discussed", short: "topics", icon: "network", color: palette.interest },
  { key: "matches", label: "Matches made", short: "matches", icon: "matches", color: palette.skill },
];

// The four numbers in one row, for the event card.
export function CounterStrip({ counters }: { counters: StatusCounters }) {
  return (
    <View style={styles.strip}>
      {COUNTERS.map((c, i) => (
        <View key={c.key} style={[styles.stripItem, i < COUNTERS.length - 1 && styles.stripDivider]}>
          <Text style={styles.stripValue}>{counters[c.key]}</Text>
          <Text style={styles.stripLabel}>{c.short}</Text>
        </View>
      ))}
    </View>
  );
}

// The four numbers as cards, with what changed since the update before.
export function CounterGrid({ counters, previous }: { counters: StatusCounters; previous: StatusCounters | null }) {
  return (
    <View style={styles.grid}>
      {COUNTERS.map((c) => {
        const delta = previous ? counters[c.key] - previous[c.key] : 0;
        return (
          <View key={c.key} style={styles.counter}>
            <View style={styles.counterHead}>
              <View style={[styles.counterIcon, { backgroundColor: c.color }]}>
                <Icon name={c.icon} size={14} color={palette.surface} />
              </View>
              <Text style={styles.counterLabel}>{c.label}</Text>
            </View>
            <View style={styles.counterValueRow}>
              <Text style={styles.counterValue}>{counters[c.key]}</Text>
              {delta > 0 && <Text style={styles.counterDelta}>{`+${delta}`}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

// Words sized by how many people care about them, like the word clouds on the live board.
export function WordChips({ words, color }: { words: CloudWord[]; color: string }) {
  const max = Math.max(1, ...words.map((w) => w.weight));
  return (
    <View style={styles.chips}>
      {words.map((w) => (
        <View key={w.text} style={styles.chip}>
          <View style={[styles.chipDot, { backgroundColor: color }]} />
          <Text style={[styles.chipText, { fontSize: MIN_CHIP_SIZE + (w.weight / max) * CHIP_SIZE_RANGE }]}>{w.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  atTop: { top: 12 },
  atBottom: { bottom: 12 },
  dateChip: { position: "absolute", left: 12, backgroundColor: "rgba(251, 251, 253, 0.94)", borderRadius: 12, paddingVertical: 6, paddingHorizontal: 9, alignItems: "center" },
  dateDay: { fontFamily: fonts.display, fontSize: 18, lineHeight: 20, color: palette.ink },
  dateMonth: { fontFamily: fonts.mono, fontSize: 10, color: palette.muted },
  live: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10, alignSelf: "flex-start" },
  liveDark: { backgroundColor: "rgba(18, 24, 38, 0.72)" },
  liveLight: { backgroundColor: "#fdeaed" },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.alert },
  liveText: { fontFamily: fonts.bodySemibold, fontSize: 11.5, color: palette.surface },
  liveTextLight: { color: palette.alert },
  strip: { flexDirection: "row", backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 18, paddingVertical: 10 },
  stripItem: { flex: 1, alignItems: "center", gap: 2 },
  stripDivider: { borderRightWidth: 1, borderColor: palette.line },
  stripValue: { fontFamily: fonts.display, fontSize: 18, color: palette.ink },
  stripLabel: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.muted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  counter: { flexBasis: "47%", flexGrow: 1, gap: 6, backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 12 },
  counterHead: { flexDirection: "row", alignItems: "center", gap: 7 },
  counterIcon: { width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  counterLabel: { fontFamily: fonts.bodySemibold, fontSize: 12, color: palette.inkSoft },
  counterValueRow: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  counterValue: { fontFamily: fonts.display, fontSize: 28, lineHeight: 30, color: palette.ink },
  counterDelta: { fontFamily: fonts.mono, fontSize: 11, color: palette.accent },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 4, paddingLeft: 8, paddingRight: 10 },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontFamily: fonts.bodyMedium, color: palette.inkSoft },
});
