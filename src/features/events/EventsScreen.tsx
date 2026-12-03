import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventCover } from "@/features/home/EventCover";
import { StatusPill } from "@/features/home/EventCards";
import type { BigBrainEvent } from "@/features/home/events";
import { Icon } from "@/features/home/icons";
import { useTabBarSpace } from "@/features/home/TabBar";
import { useEvents } from "@/features/home/useEvents";
import { useBigBrainStatus } from "@/features/join/useBigBrainStatus";
import { fonts, palette } from "@/features/onboarding/theme";

import { CounterStrip, DateChip, eventDay, LivePill, opensOn } from "./event-parts";
import { hottestTopic } from "./event-status";
import { useEventStatus } from "./useEventStatus";

const SIDE = 22;
const HERO_HEIGHT = 220;
const THUMB = 64;
const JOIN_ROUTE = "/join-big-brain";

function useOpenEvent() {
  const router = useRouter();
  return (event: BigBrainEvent) => router.push({ pathname: "/event/[id]", params: { id: event.id } });
}

function LiveEvent({ event, width }: { event: BigBrainEvent; width: number }) {
  const router = useRouter();
  const open = useOpenEvent();
  const { status: bigBrain } = useBigBrainStatus();
  const { status, examples, own } = useEventStatus();
  const hottest = status ? hottestTopic(status) : null;
  return (
    <Pressable style={styles.live} onPress={() => open(event)} accessibilityRole="button" accessibilityLabel={`Open ${event.name}`}>
      <View style={[styles.hero, { width, height: HERO_HEIGHT }]}>
        <EventCover kind={event.cover} title={event.name} width={width} height={HERO_HEIGHT} />
        <View style={styles.liveCorner}>
          <LivePill />
        </View>
        <View style={styles.heroFoot}>
          <StatusPill
            event={event}
            status={bigBrain}
            onJoin={(sync) => router.push({ pathname: JOIN_ROUTE, params: sync ? { event: event.name, sync: "1" } : { event: event.name } })}
          />
          <View style={styles.people}>
            <Icon name="matches" size={15} color={palette.surface} />
            <Text style={styles.peopleText}>{event.people}</Text>
          </View>
        </View>
        <DateChip event={event} place="top" />
      </View>
      <View>
        <Text style={styles.name}>{event.name}</Text>
        <Text style={styles.meta}>{`Today · ${event.venue}, ${event.city}`}</Text>
      </View>
      {status && <CounterStrip counters={status.counters} own={own} />}
      {hottest && (
        <View style={styles.hotRow}>
          <Text style={styles.hotTag}>hottest topic</Text>
          <Text style={styles.hotText}>{hottest}</Text>
          {examples && <Text style={styles.example}>example</Text>}
        </View>
      )}
      <View style={styles.more}>
        <Text style={styles.moreText}>See what’s happening</Text>
        <Icon name="chevron" size={14} color={palette.person} />
      </View>
    </Pressable>
  );
}

function EventRow({ event }: { event: BigBrainEvent }) {
  const open = useOpenEvent();
  return (
    <Pressable style={styles.row} onPress={() => open(event)} accessibilityRole="button">
      <View style={styles.thumb}>
        <EventCover kind={event.cover} title={event.name} width={THUMB} height={THUMB} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{event.name}</Text>
        <Text style={styles.rowSub}>{`${eventDay(event)} · ${event.venue}, ${event.city}`}</Text>
      </View>
      <Text style={styles.opens}>{opensOn(event)}</Text>
    </Pressable>
  );
}

function Label({ title, count }: { title: string; count?: number }) {
  return (
    <View style={styles.label}>
      <Text style={styles.labelText}>{title}</Text>
      {count !== undefined && <Text style={styles.labelText}>{count}</Text>}
    </View>
  );
}

// Events: the one that is on now first, big, with joining or syncing and its live numbers; then what's coming up.
export function EventsScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const { width } = useWindowDimensions();
  const { status } = useBigBrainStatus();
  const events = useEvents(status);
  const live = events.filter((e) => e.live);
  const upcoming = events.filter((e) => !e.live);
  const summary = [live.length > 0 && `${live.length} live now`, upcoming.length > 0 && `${upcoming.length} coming up`].filter(Boolean).join(" · ");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: bottomSpace }}>
      <View style={styles.pad}>
        <Text style={styles.title}>Events</Text>
        <Text style={styles.sum}>{summary || "no events yet"}</Text>
      </View>

      {live.length > 0 && <Label title="happening now" />}
      {live.map((event) => (
        <LiveEvent key={event.id} event={event} width={width - SIDE * 2} />
      ))}

      {upcoming.length > 0 && <Label title="coming up" count={upcoming.length} />}
      <View style={styles.pad}>
        {upcoming.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </View>

      <Label title="past" />
      <Text style={styles.note}>Events you went to stay here, with the people you met and the topics of the day.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  pad: { paddingHorizontal: SIDE },
  title: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: -1, color: palette.ink, marginTop: 8 },
  sum: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted, marginTop: 6 },
  label: { flexDirection: "row", justifyContent: "space-between", marginTop: 22, marginBottom: 10, marginHorizontal: SIDE },
  labelText: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  live: { marginHorizontal: SIDE, gap: 10 },
  hero: { borderRadius: 22, overflow: "hidden", backgroundColor: palette.ink },
  liveCorner: { position: "absolute", top: 12, right: 12 },
  heroFoot: { position: "absolute", left: 12, right: 12, bottom: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  people: { flexDirection: "row", alignItems: "center", gap: 5 },
  peopleText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.surface },
  name: { fontFamily: fonts.display, fontSize: 18, color: palette.ink },
  meta: { fontFamily: fonts.body, fontSize: 13, color: palette.muted, marginTop: 2 },
  hotRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  hotTag: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.interest, backgroundColor: palette.interestSoft, borderRadius: 999, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 3 },
  hotText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.inkSoft },
  example: { fontFamily: fonts.mono, fontSize: 10, color: palette.surface, backgroundColor: palette.company, borderRadius: 999, overflow: "hidden", paddingHorizontal: 7, paddingVertical: 1 },
  more: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  moreText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.person },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  thumb: { width: THUMB, height: THUMB, borderRadius: 16, overflow: "hidden", backgroundColor: "#cfd8e4" },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  rowSub: { fontFamily: fonts.body, fontSize: 12.5, color: palette.muted },
  opens: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  note: { marginHorizontal: SIDE, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 14, fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted },
});
