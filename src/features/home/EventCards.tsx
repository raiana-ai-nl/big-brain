import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { usePendingSync } from "@/features/big-brain/pending-sync";
import type { BigBrainStatus } from "@/features/join/useBigBrainStatus";
import { fonts, palette } from "@/features/onboarding/theme";

import { EventCover } from "./EventCover";
import type { BigBrainEvent } from "./events";
import { Icon } from "./icons";

const CARD_WIDTH = 236;
const CARD_HEIGHT = 262;
const JOIN_ROUTE = "/join-big-brain";
const MY_CODE_ROUTE = "/my-code";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" });
const WEEKDAY_TIME = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function isToday(date: Date): boolean {
  return date.toDateString() === new Date().toDateString();
}

function when(event: BigBrainEvent): string {
  const date = new Date(event.startsAt);
  const day = isToday(date) ? `Today ${TIME.format(date)}` : WEEKDAY_TIME.format(date);
  return `${day} · ${event.city}`;
}

export function StatusPill({ event, status, onJoin }: { event: BigBrainEvent; status: BigBrainStatus; onJoin: (sync: boolean) => void }) {
  const syncPending = usePendingSync() !== null;
  if (!event.live) {
    return (
      <View style={[styles.pill, styles.pillMuted]}>
        <Text style={styles.pillMutedText}>Opens on the day</Text>
      </View>
    );
  }
  const online = status === "online";
  const label = !online ? "Join the event Wi‑Fi" : syncPending ? "Sync your changes" : "Join the Big Brain";
  return (
    <Pressable onPress={() => onJoin(online && syncPending)} style={[styles.pill, online ? styles.pillJoin : styles.pillWifi]} accessibilityRole="button">
      <Icon name={online ? "network" : "wifi"} size={14} color={online ? palette.surface : palette.ink} />
      <Text style={[styles.pillText, online && styles.pillJoinText]}>{label}</Text>
      {online && syncPending && <View style={styles.badge} accessibilityLabel="Changes to sync" />}
    </Pressable>
  );
}

function EventCard({ event, status }: { event: BigBrainEvent; status: BigBrainStatus }) {
  const router = useRouter();
  const date = new Date(event.startsAt);
  return (
    <View style={styles.card}>
      <View style={styles.cover}>
        <EventCover kind={event.cover} title={event.name} width={CARD_WIDTH} height={CARD_HEIGHT} />
        <View style={styles.dateChip}>
          <Text style={styles.dateDay}>{DAY.format(date)}</Text>
          <Text style={styles.dateMonth}>{MONTH.format(date).toUpperCase()}</Text>
        </View>
        <Pressable onPress={() => router.push(MY_CODE_ROUTE)} style={styles.corner} accessibilityLabel={`My code for ${event.name}`} hitSlop={6}>
          <Icon name="qr" size={18} />
        </Pressable>
        <View style={styles.foot}>
          <StatusPill event={event} status={status} onJoin={(sync) => router.push({ pathname: JOIN_ROUTE, params: sync ? { event: event.name, sync: "1" } : { event: event.name } })} />
          <View style={styles.people}>
            <Icon name="matches" size={15} color={palette.surface} />
            <Text style={styles.peopleText}>{event.people}</Text>
          </View>
        </View>
      </View>
      <Text style={styles.name}>{event.name}</Text>
      <Text style={styles.meta}>{when(event)}</Text>
    </View>
  );
}

// "Your events": tall swipeable cards with the event's cover, its date, your code and the Big Brain status.
export function EventCards({ events, status }: { events: BigBrainEvent[]; status: BigBrainStatus }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} snapToInterval={CARD_WIDTH + 14} decelerationRate="fast">
      {events.map((event) => (
        <EventCard key={event.id} event={event} status={status} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 22, gap: 14 },
  card: { width: CARD_WIDTH, gap: 6 },
  cover: { width: CARD_WIDTH, height: CARD_HEIGHT, borderRadius: 20, overflow: "hidden", backgroundColor: palette.ink },
  dateChip: { position: "absolute", top: 12, left: 12, backgroundColor: "rgba(251, 251, 253, 0.94)", borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6, alignItems: "center" },
  dateDay: { fontFamily: fonts.display, fontSize: 18, lineHeight: 20, color: palette.ink },
  dateMonth: { fontFamily: fonts.mono, fontSize: 10, color: palette.muted },
  corner: { position: "absolute", top: 12, right: 12, width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(251, 251, 253, 0.94)", alignItems: "center", justifyContent: "center" },
  foot: { position: "absolute", left: 12, right: 12, bottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 11 },
  pillJoin: { backgroundColor: palette.accent },
  pillWifi: { backgroundColor: "rgba(251, 251, 253, 0.94)" },
  pillMuted: { backgroundColor: "rgba(251, 251, 253, 0.7)" },
  pillText: { fontFamily: fonts.bodySemibold, fontSize: 12, color: palette.ink },
  pillJoinText: { color: palette.surface },
  badge: { position: "absolute", top: -3, right: -3, width: 11, height: 11, borderRadius: 6, backgroundColor: palette.alert, borderWidth: 2, borderColor: "#ffffff" },
  pillMutedText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.inkSoft },
  people: { flexDirection: "row", alignItems: "center", gap: 5 },
  peopleText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.surface },
  name: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink, marginTop: 2 },
  meta: { fontFamily: fonts.body, fontSize: 13, color: palette.muted, marginTop: -3 },
});
