import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { BigBrainEvent } from "@/features/home/events";
import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const OPENS = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

type Props = { events: BigBrainEvent[] | null; onPick: (event: BigBrainEvent) => void; onCancel: () => void };

function EventRow({ event, onPick }: { event: BigBrainEvent; onPick: (event: BigBrainEvent) => void }) {
  const date = new Date(event.startsAt);
  return (
    <Pressable
      style={[styles.row, !event.live && styles.rowOff]}
      onPress={() => onPick(event)}
      disabled={!event.live}
      accessibilityRole="button"
      accessibilityState={{ disabled: !event.live }}
      accessibilityLabel={event.live ? `Sync to ${event.name}` : `${event.name} opens ${OPENS.format(date)}`}
    >
      <View style={[styles.icon, event.live ? styles.iconLive : styles.iconOff]}>
        <Icon name="network" size={18} color={event.live ? palette.surface : palette.muted} />
      </View>
      <View style={styles.text}>
        <Text style={styles.name}>{event.name}</Text>
        <Text style={styles.meta}>{`${DAY.format(date)} · ${event.city}`}</Text>
      </View>
      {event.live ? <Text style={styles.sync}>Sync</Text> : <Text style={styles.opens}>{`opens ${OPENS.format(date)}`}</Text>}
    </Pressable>
  );
}

// Which event's Big Brain gets your changes, when you're registered for more than one. Only an event that is on can be synced.
export function SyncChooser({ events, onPick, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={events !== null} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.root}>
        <Pressable style={styles.veil} onPress={onCancel} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.grab} />
          <View style={styles.head}>
            <Text style={styles.title}>Sync to which event?</Text>
            <Pressable onPress={onCancel} hitSlop={10} accessibilityRole="button">
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          </View>
          <Text style={styles.lead}>Each event keeps its own graph on Braive. Your changes go to the one you pick.</Text>
          <View>
            {(events ?? []).map((event) => (
              <EventRow key={event.id} event={event} onPick={onPick} />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  veil: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(18, 24, 38, 0.32)" },
  sheet: { backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 10, gap: 10 },
  grab: { alignSelf: "center", width: 38, height: 5, borderRadius: 3, backgroundColor: palette.line },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 6 },
  title: { fontFamily: fonts.display, fontSize: 22, color: palette.ink },
  cancel: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.muted },
  lead: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  rowOff: { opacity: 0.6 },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  iconLive: { backgroundColor: palette.accent },
  iconOff: { backgroundColor: "#f1f3f7" },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  meta: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  sync: { fontFamily: fonts.bodySemibold, fontSize: 13, color: palette.surface, backgroundColor: palette.accent, borderRadius: 999, overflow: "hidden", paddingHorizontal: 12, paddingVertical: 6 },
  opens: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
});
