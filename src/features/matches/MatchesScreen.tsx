import { useState, type ReactNode } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarSpace } from "@/features/home/TabBar";
import { useMatches } from "@/features/home/useMatches";
import { MoreMatchesButton } from "@/features/more-matches/MoreMatchesButton";
import { fonts, palette } from "@/features/onboarding/theme";

import { groupByDay } from "./match-format";
import { AcceptedRow, PassedRow, ReviewCard, WaitingRow } from "./MatchRows";
import { MatchesSkeleton } from "./MatchSkeletons";
import { PullToMatch, usePullScroll } from "./PullToMatch";

type Pane = "review" | "accepted" | "passed";

const PANES: { key: Pane; label: string }[] = [
  { key: "review", label: "To review" },
  { key: "accepted", label: "Accepted" },
  { key: "passed", label: "Passed" },
];

function Note({ children }: { children: string }) {
  return <Text style={styles.note}>{children}</Text>;
}

function Segment({ pane, counts, onChange }: { pane: Pane; counts: Record<Pane, number> | null; onChange: (pane: Pane) => void }) {
  return (
    <View style={styles.seg} accessibilityRole="tablist">
      {PANES.map(({ key, label }) => {
        const on = key === pane;
        return (
          <Pressable key={key} onPress={() => onChange(key)} style={[styles.segItem, on && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[styles.segText, on && styles.segTextOn]}>{label}</Text>
            {counts && <Text style={styles.segCount}>{counts[key]}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

function List({ children }: { children: ReactNode }) {
  return <View style={styles.list}>{children}</View>;
}

// The Matches tab: matches to review newest first, the people you both said yes to, and the ones you passed.
export function MatchesScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const [pane, setPane] = useState<Pane>("review");
  const { toReview, accepted, waiting, passed, loading, failed, refreshing, refresh, decide } = useMatches();
  const counts: Record<Pane, number> = { review: toReview.length, accepted: accepted.length + waiting.length, passed: passed.length };
  const offline = failed && toReview.length + accepted.length + waiting.length + passed.length === 0;
  const { scrollY, onScroll } = usePullScroll();

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        style={styles.screen}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="transparent" />}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: bottomSpace }}
      >
        <View style={styles.pad}>
          <Text style={styles.title}>Matches</Text>
          <Text style={styles.sum}>newest first</Text>
          <Segment pane={pane} counts={loading ? null : counts} onChange={setPane} />
        </View>
        <MoreMatchesButton />

        {loading && <MatchesSkeleton />}
        {!loading && offline && <Note>Join the event Wi‑Fi to see your matches.</Note>}

        {!loading && !offline && pane === "review" &&
          (toReview.length === 0 ? (
            <Note>No matches to review. The agents keep looking while you’re at the event, and you’ll get a notification.</Note>
          ) : (
            groupByDay(toReview).map((group) => (
              <View key={group.label}>
                <Text style={styles.day}>{group.label}</Text>
                <View style={styles.cards}>
                  {group.matches.map((match) => (
                    <ReviewCard key={match.id} match={match} onDecide={(accept) => decide(match.id, accept)} />
                  ))}
                </View>
              </View>
            ))
          ))}

        {!loading && !offline && pane === "accepted" &&
          (counts.accepted === 0 ? (
            <Note>When you and a match both press Meet, they show up here with their name.</Note>
          ) : (
            <List>
              {accepted.map((match) => (
                <AcceptedRow key={match.id} match={match} />
              ))}
              {waiting.map((match) => (
                <WaitingRow key={match.id} match={match} />
              ))}
            </List>
          ))}

        {!loading && !offline && pane === "passed" &&
          (passed.length === 0 ? (
            <Note>Matches you pass end up here.</Note>
          ) : (
            <List>
              {passed.map((match) => (
                <PassedRow key={match.id} match={match} />
              ))}
            </List>
          ))}
      </Animated.ScrollView>
      <PullToMatch scrollY={scrollY} refreshing={refreshing} top={insets.top} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  pad: { paddingHorizontal: 22 },
  title: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: -1, color: palette.ink, marginTop: 8 },
  sum: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted, marginTop: 6 },
  seg: { flexDirection: "row", alignSelf: "flex-start", backgroundColor: "#f1f3f7", borderRadius: 999, padding: 3, gap: 2, marginTop: 16 },
  segItem: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  segOn: { backgroundColor: "#ffffff", shadowColor: palette.ink, shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  segText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.muted },
  segTextOn: { color: palette.ink },
  segCount: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  day: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, marginTop: 20, marginBottom: 8, marginHorizontal: 22 },
  cards: { gap: 12, paddingHorizontal: 22 },
  list: { marginTop: 14, marginHorizontal: 22 },
  note: { marginTop: 18, marginHorizontal: 22, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 16, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
});
