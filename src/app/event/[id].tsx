import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePendingSync } from "@/features/braive/pending-sync";
import { DeleteMyData } from "@/features/events/DeleteMyData";
import { EventRecap } from "@/features/events/EventRecap";
import { CounterGrid, DateChip, eventDay, eventTime, LivePill, WordChips } from "@/features/events/event-parts";
import { hottestTopic } from "@/features/events/event-status";
import { LiveNetwork } from "@/features/events/LiveNetwork";
import { useEventStatus } from "@/features/events/useEventStatus";
import type { BigBrainEvent } from "@/features/home/events";
import { DuoIcon, Icon, type IconName } from "@/features/home/icons";
import { useEvents } from "@/features/home/useEvents";
import { useMatches } from "@/features/home/useMatches";
import { useBigBrainStatus } from "@/features/join/useBigBrainStatus";
import { useMeetings } from "@/features/meeting/meeting-store";
import { slot, tableName } from "@/features/meetups/meetup-format";
import { useTableFeed } from "@/features/meetups/useTableFeed";
import { fonts, palette } from "@/features/onboarding/theme";

const COVER_HEIGHT = 150;
const COVER_TOP_GAP = 6;
const EVENTS_ROUTE = "/events";
const JOIN_ROUTE = "/join-big-brain";
const MY_CODE_ROUTE = "/my-code";
const UPDATED_TICK_S = 5;

function RoundButton({ icon, label, onPress, flip = false }: { icon: IconName; label: string; onPress: () => void; flip?: boolean }) {
  return (
    <Pressable onPress={onPress} style={styles.round} hitSlop={8} accessibilityRole="button" accessibilityLabel={label}>
      <View style={flip && styles.flip}>
        <Icon name={icon} size={17} />
      </View>
    </Pressable>
  );
}

function Label({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.label}>
      <Text style={styles.labelText}>{title}</Text>
      {hint && <Text style={styles.labelText}>{hint}</Text>}
    </View>
  );
}

function JoinButton({ event }: { event: BigBrainEvent }) {
  const router = useRouter();
  const pending = usePendingSync() !== null;
  const { status } = useBigBrainStatus();
  const online = status === "online";
  const text = !online ? "Join the event Wi‑Fi" : pending ? "Sync your changes" : "Join Braive";
  return (
    <Pressable
      style={[styles.join, !online && styles.joinOffline]}
      onPress={() => router.push({ pathname: JOIN_ROUTE, params: online && pending ? { event: event.name, sync: "1" } : { event: event.name } })}
      accessibilityRole="button"
    >
      <Icon name={online ? "network" : "wifi"} size={18} color={online ? palette.surface : palette.ink} />
      <Text style={[styles.joinText, !online && styles.joinTextOffline]}>{text}</Text>
      {online && pending && <View style={styles.badge} accessibilityLabel="Changes to sync" />}
    </Pressable>
  );
}

function YouRow({ icon, title, sub, onPress }: { icon: IconName; title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable style={styles.youRow} onPress={onPress} accessibilityRole="button">
      <View style={styles.youIcon}>
        <Icon name={icon} size={17} />
      </View>
      <View style={styles.youText}>
        <Text style={styles.youTitle}>{title}</Text>
        <Text style={styles.youSub}>{sub}</Text>
      </View>
      <Icon name="chevron" size={14} color={palette.muted} />
    </Pressable>
  );
}

function YouAtThisEvent() {
  const router = useRouter();
  const { accepted, toReview } = useMatches();
  const { meetups } = useTableFeed();
  const meetings = useMeetings();
  const table = meetups[0];
  return (
    <View style={styles.you}>
      <YouRow icon="matches" title="Matches" sub={`${accepted.length} accepted · ${toReview.length === 0 ? "none" : toReview.length} to review`} onPress={() => router.push("/matches")} />
      <YouRow
        icon="people"
        title="Your table"
        sub={table ? `${tableName(table)} · ${slot(table)} · ${table.room}` : "No table yet"}
        onPress={() => (table ? router.push({ pathname: "/meetup/[id]", params: { id: table.id } }) : router.push("/meetings"))}
      />
      <YouRow icon="mic" title="Meetings you recorded" sub={meetings.length === 0 ? "None yet" : `${meetings.length}, topics shared with Braive`} onPress={() => router.push("/meetings")} />
    </View>
  );
}

function updatedText(updatedAt: number | null): string {
  if (!updatedAt) return "";
  const seconds = Math.round((Date.now() - updatedAt) / 1000);
  return seconds < UPDATED_TICK_S ? "just updated" : `updated ${seconds} s ago`;
}

// One event: its Big Brain drawn live, joining or syncing, the live board (numbers, hottest topic, what people talk
// about, skills in the room) and what you did there. The board is Big Brain's open status, refreshed every 10 s.
export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { status: bigBrain } = useBigBrainStatus();
  const events = useEvents(bigBrain);
  const event = events.find((e) => e.id === id);
  const { status, previous, updatedAt, examples, own } = useEventStatus();
  const back = () => (router.canGoBack() ? router.back() : router.replace(EVENTS_ROUTE));
  const hottest = status ? hottestTopic(status) : null;
  const coverHeight = insets.top + COVER_HEIGHT;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={[styles.cover, { height: coverHeight }]}>
          <LiveNetwork status={event?.live ? status : null} width={width} height={coverHeight} top={insets.top + COVER_TOP_GAP} />
          <View style={[styles.topButtons, { top: insets.top + 6 }]}>
            <RoundButton icon="chevron" label="Back to events" onPress={back} flip />
            <RoundButton icon="qr" label="My code" onPress={() => router.push(MY_CODE_ROUTE)} />
          </View>
          {event && <DateChip event={event} place="bottom" />}
          {event?.live && (
            <View style={styles.liveCorner}>
              <LivePill />
            </View>
          )}
        </View>

        {!event ? (
          <Text style={styles.missing}>This event is not in your list.</Text>
        ) : (
          <View>
            <View style={styles.pad}>
              <Text style={styles.name}>{event.name}</Text>
              <Text style={styles.meta}>{`${eventDay(event)} · from ${eventTime(event)} · ${event.venue}, ${event.city}`}</Text>
            </View>

            {event.live ? (
              <View style={styles.action}>
                <JoinButton event={event} />
              </View>
            ) : (
              <Text style={styles.note}>{`Opens on ${eventDay(event)}. Join the event Wi‑Fi on the day, and its graph on Braive comes alive here.`}</Text>
            )}

            {event.live && status && (
              <>
                <Label title={examples ? "right now · example" : "right now"} hint={updatedText(updatedAt)} />
                <View style={styles.pad}>
                  <CounterGrid counters={status.counters} previous={previous} own={own} />
                </View>
                {hottest && (
                  <View style={styles.hottest}>
                    <View style={styles.hottestIcon}>
                      <DuoIcon name="interest" size={24} />
                    </View>
                    <View>
                      <Text style={styles.hottestTag}>hottest topic</Text>
                      <Text style={styles.hottestText}>{hottest}</Text>
                    </View>
                  </View>
                )}
                <Label title="what people talk about" hint={own ? "sized by people" : "sized by interest"} />
                <View style={styles.pad}>
                  <WordChips words={status.topics} color={palette.interest} />
                </View>
                <Label title="skills in the room" hint="sized by people" />
                <View style={styles.pad}>
                  <WordChips words={status.skills} color={palette.skill} />
                </View>
              </>
            )}

            <Label title="you at this event" />
            <View style={styles.pad}>
              <YouAtThisEvent />
            </View>

            <Label title="after the event" />
            <View style={styles.pad}>
              <EventRecap eventName={event.name} />
            </View>

            <Label title="your data" />
            <View style={styles.pad}>
              <DeleteMyData />
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  pad: { paddingHorizontal: 22 },
  cover: { borderBottomLeftRadius: 26, borderBottomRightRadius: 26, overflow: "hidden" },
  topButtons: { position: "absolute", left: 16, right: 16, flexDirection: "row", justifyContent: "space-between" },
  round: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(251, 251, 253, 0.94)", alignItems: "center", justifyContent: "center", shadowColor: palette.ink, shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  flip: { transform: [{ scaleX: -1 }] },
  liveCorner: { position: "absolute", right: 14, bottom: 14 },
  missing: { margin: 22, fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  name: { fontFamily: fonts.display, fontSize: 28, lineHeight: 30, letterSpacing: -0.5, color: palette.ink, marginTop: 14 },
  meta: { fontFamily: fonts.body, fontSize: 13.5, color: palette.muted, marginTop: 6 },
  action: { marginHorizontal: 22, marginTop: 14 },
  join: { height: 48, borderRadius: 15, backgroundColor: palette.accent, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  joinOffline: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line },
  joinText: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  joinTextOffline: { color: palette.ink },
  badge: { position: "absolute", top: -4, right: -4, width: 13, height: 13, borderRadius: 7, backgroundColor: palette.alert, borderWidth: 2, borderColor: "#ffffff" },
  note: { marginHorizontal: 22, marginTop: 14, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 14, fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted },
  label: { flexDirection: "row", justifyContent: "space-between", marginTop: 22, marginBottom: 10, marginHorizontal: 22 },
  labelText: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  hottest: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 22, marginTop: 12, backgroundColor: palette.interestSoft, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 },
  hottestIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center" },
  hottestTag: { fontFamily: fonts.mono, fontSize: 10.5, color: palette.interest },
  hottestText: { fontFamily: fonts.bodySemibold, fontSize: 16, color: palette.ink },
  you: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, paddingHorizontal: 14 },
  youRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  youIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center" },
  youText: { flex: 1 },
  youTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  youSub: { fontFamily: fonts.body, fontSize: 12, color: palette.muted, marginTop: 1 },
});
