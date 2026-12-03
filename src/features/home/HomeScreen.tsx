import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BraiveMark } from "@/features/brand/BraiveMark";
import { NoGraphCard } from "@/features/build-graph/NoGraphCard";
import type { DashboardGraph } from "@/features/dashboard/load-graph";
import { useBigBrainStatus } from "@/features/join/useBigBrainStatus";
import { PullToMatch, usePullScroll } from "@/features/matches/PullToMatch";
import { fonts, palette } from "@/features/onboarding/theme";

import { EventCards } from "./EventCards";
import { GraphStrip } from "./GraphStrip";
import { Icon } from "./icons";
import { MatchCards } from "./MatchCards";
import { MeetingList } from "./MeetingList";
import { MeetupCards } from "./MeetupCards";
import { useTabBarSpace } from "./TabBar";
import { useMatches } from "./useMatches";
import { currentEvent, useEvents } from "./useEvents";
import { useMeetups } from "./useMeetups";

const MY_CODE_ROUTE = "/my-code";
const MATCHES_ROUTE = "/matches";
const MEETINGS_ROUTE = "/meetings";
const ME_ROUTE = "/me";
const MORNING_ENDS = 12;
const AFTERNOON_ENDS = 18;
const HEADER_DATE = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < MORNING_ENDS) return "Good morning,";
  return hour < AFTERNOON_ENDS ? "Good afternoon," : "Good evening,";
}

function firstName(graph: DashboardGraph | null): string {
  return graph?.nodes[0]?.title.trim().split(/\s+/)[0] ?? "there";
}

function Section({
  title,
  link,
  onLink,
  children,
}: {
  title: string;
  link?: string;
  onLink?: () => void;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {link && (
          <Pressable onPress={onLink} hitSlop={8} accessibilityRole="link">
            <Text style={styles.sectionLink}>{link}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

// Home: greeting, your events, matches to review, meetings and your graph, above the floating menu. Without a graph
// (skipped in onboarding) the graph section asks for the LinkedIn PDF instead.
export function HomeScreen({ graph }: { graph: DashboardGraph | null }) {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const router = useRouter();
  const { status, checkNow } = useBigBrainStatus();
  const events = useEvents(status);
  const city = currentEvent(events)?.city;
  const { toReview, accepted, loading, failed, refreshing, refresh, decide } = useMatches();
  const meetups = useMeetups();
  const now = new Date();
  const pullToRefresh = () => void Promise.all([refresh(), checkNow()]);
  const { scrollY, onScroll } = usePullScroll();

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        style={styles.screen}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} tintColor="transparent" />}
        contentContainerStyle={{
          paddingTop: insets.top + 4,
          paddingBottom: bottomSpace,
        }}
      >
        <View style={styles.pad}>
          <View style={styles.topRow}>
            <View style={styles.brandRow}>
              <BraiveMark size={26} />
              <Text
                style={styles.date}
              >{[HEADER_DATE.format(now), city].filter(Boolean).join(" · ").toLowerCase()}</Text>
            </View>
            <Pressable
              style={styles.code}
              onPress={() => router.push(MY_CODE_ROUTE)}
              accessibilityRole="button"
            >
              <Icon name="qr" size={16} />
              <Text style={styles.codeText}>My code</Text>
            </Pressable>
          </View>
          <Text style={styles.hello}>
            {greeting(now)}
            {"\n"}
            <Text style={styles.helloName}>{`${firstName(graph)}.`}</Text>
          </Text>
        </View>

        <Section title="Your events">
          <EventCards events={events} status={status} />
        </Section>

        {meetups.length > 0 && (
          <Section title="Your meetup">
            <MeetupCards meetups={meetups} />
          </Section>
        )}

        <Section
          title="Matches to review"
          link="See all matches ›"
          onLink={() => router.push(MATCHES_ROUTE)}
        >
          <MatchCards
            matches={toReview}
            loading={loading}
            failed={failed}
            onDecide={decide}
          />
        </Section>

        <Section
          title="Meetings"
          link="All"
          onLink={() => router.push(MEETINGS_ROUTE)}
        >
          <MeetingList meetings={accepted} />
        </Section>

        {graph ? (
          <Section
            title="Your graph"
            link="Open"
            onLink={() => router.push(ME_ROUTE)}
          >
            <GraphStrip graph={graph} onOpen={() => router.push(ME_ROUTE)} />
          </Section>
        ) : (
          <Section title="Your graph">
            <View style={styles.pad}>
              <NoGraphCard />
            </View>
          </Section>
        )}
      </Animated.ScrollView>
      <PullToMatch scrollY={scrollY} refreshing={refreshing} top={insets.top} />
      <BlurView
        intensity={30}
        tint="light"
        style={[styles.statusFade, { height: insets.top }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  statusFade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(251, 251, 253, 0.7)",
  },
  pad: { paddingHorizontal: 22 },
  topRow: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  date: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted },
  code: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 8,
    paddingRight: 10,
  },
  codeText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.ink },
  hello: {
    fontFamily: fonts.display,
    fontSize: 40,
    lineHeight: 42,
    letterSpacing: -1,
    color: palette.ink,
    marginTop: 4,
  },
  helloName: { color: palette.muted },
  section: { marginTop: 26, gap: 10 },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingHorizontal: 22,
  },
  sectionTitle: {
    fontFamily: fonts.bodySemibold,
    fontSize: 14,
    color: palette.ink,
  },
  sectionLink: { fontFamily: fonts.body, fontSize: 13, color: palette.muted },
});
