import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

import type { Met } from "../exchange";
import type { MeetState } from "../useMeetExchange";

import type { ConnectionSummary, SharedThing } from "./connection-summary";
import { HiveBuild } from "./HiveBuild";
import { HiveTags } from "./HiveTags";

type Props = {
  phase: MeetState["phase"];
  met: Met | null;
  summary: ConnectionSummary | null;
  onClose: () => void;
  onMeetAnother: () => void;
  // Opens the person in Connections; without it (the preview) the message offers "Meet someone else" instead.
  onOpenConnection?: () => void;
};

const BUILD_MS = 2200;
const LOCK_MS = 450;
const REVEAL_DELAY_MS = 350;
const REVEAL_MS = 500;
const MAX_HIVE = 240;
const SIDE_SPACE = 96;
// The message under the hive needs a bit over half of the screen.
const HIVE_SHARE_OF_HEIGHT = 0.27;
const MAX_CHIPS = 3;

const firstName = (met: Met | null) => met?.name?.split(/\s+/)[0] ?? "them";

function statusText(phase: MeetState["phase"], built: boolean): string | null {
  if (phase === "connecting") return "found their phone · connecting";
  if (phase === "exchanging") return built ? "finding what you share" : "swapping your graphs · phone to phone";
  return null;
}

function bodyText(met: Met): string {
  if (!met.told) return "Your graphs are now on each other’s phones.";
  if (met.matchId && !met.bothConfirmed) return "Your graphs are now on each other’s phones. Braive marks you as met once their phone confirms too.";
  return "Your graphs are now on each other’s phones, and Braive knows you met.";
}

function privacyText(met: Met): string {
  const theirs = `${firstName(met)}’s graph stays on your phone and is never sent to Braive.`;
  return met.told ? `Braive only saved that you met. ${theirs}` : `Braive couldn’t be reached; it hears that you met on your next sync. ${theirs}`;
}

function Chips({ shared }: { shared: SharedThing[] }) {
  if (shared.length === 0) return null;
  return (
    <View style={styles.chips}>
      {shared.slice(0, MAX_CHIPS).map((thing) => (
        <View key={`${thing.kind}:${thing.name}`} style={styles.chip}>
          <View style={[styles.chipDot, { backgroundColor: thing.kind === "skill" ? palette.skill : palette.interest }]} />
          <Text style={styles.chipText}>{thing.name}</Text>
        </View>
      ))}
    </View>
  );
}

type MessageProps = Pick<Props, "summary" | "onClose" | "onMeetAnother" | "onOpenConnection"> & { met: Met; reveal: SharedValue<number> };

function Message({ met, summary, reveal, onClose, onMeetAnother, onOpenConnection }: MessageProps) {
  const rise = useAnimatedStyle(() => ({ opacity: reveal.get(), transform: [{ translateY: interpolate(reveal.get(), [0, 1], [18, 0]) }] }));
  return (
    <Animated.View style={[styles.message, rise]}>
      <View style={styles.kickerRow}>
        <Icon name="check" size={14} color={palette.accent} />
        <Text style={styles.kicker}>connected · phone to phone</Text>
      </View>
      <Text style={styles.title}>{`You’re connected\nwith ${firstName(met)}`}</Text>
      <Text style={styles.body}>{bodyText(met)}</Text>
      <View style={styles.private}>
        <Icon name="lock" size={15} color={palette.accent} />
        <Text style={styles.privateText}>{privacyText(met)}</Text>
      </View>
      <Chips shared={summary?.shared ?? []} />
      <View style={styles.buttons}>
        <Pressable style={[styles.button, styles.primary]} onPress={onOpenConnection ?? onClose} accessibilityRole="button">
          <Text style={styles.primaryText}>{onOpenConnection ? `See ${firstName(met)} in Connections` : "Done"}</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.ghost]} onPress={onOpenConnection ? onClose : onMeetAnother} accessibilityRole="button">
          <Text style={styles.ghostText}>{onOpenConnection ? "Done" : "Meet someone else"}</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

// One run of the moment, from the phones finding each other to "You're connected". The hive builds while the graphs
// swap; once this phone has the other's graph, the green cell locks the halves together and the message rises.
function Moment({ phase, met, summary, onClose, onMeetAnother, onOpenConnection }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - SIDE_SPACE, MAX_HIVE, height * HIVE_SHARE_OF_HEIGHT);
  const build = useSharedValue(0);
  const lock = useSharedValue(0);
  const reveal = useSharedValue(0);
  const [built, setBuilt] = useState(false);
  const done = phase === "done" && met !== null;

  useEffect(() => {
    build.set(withTiming(1, { duration: BUILD_MS, easing: Easing.linear }));
    const timer = setTimeout(() => setBuilt(true), BUILD_MS);
    return () => clearTimeout(timer);
  }, [build]);

  useEffect(() => {
    if (!built || !done) return;
    lock.set(withTiming(1, { duration: LOCK_MS }));
    reveal.set(withDelay(REVEAL_DELAY_MS, withTiming(1, { duration: REVEAL_MS })));
  }, [built, done, lock, reveal]);

  const status = statusText(phase, built);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
      <View style={[styles.pill, !status && styles.hidden]}>
        <View style={styles.pillDot} />
        <Text style={styles.pillText}>{status ?? " "}</Text>
      </View>
      <View style={[styles.hive, { width: size, height: size }]}>
        <HiveBuild size={size} build={build} lock={lock} reveal={reveal} />
        {summary && <HiveTags size={size} summary={summary} reveal={reveal} />}
      </View>
      <View style={[styles.sides, { width: size }]}>
        <Text style={styles.side}>you</Text>
        <Text style={styles.side}>{firstName(met)}</Text>
      </View>
      <View style={styles.spacer} />
      {done && met && <Message met={met} summary={summary} reveal={reveal} onClose={onClose} onMeetAnother={onMeetAnother} onOpenConnection={onOpenConnection} />}
    </View>
  );
}

// "You're connected": a full-screen moment over the code screen while two phones swap their graphs, built from the
// Braive logo. Mounted fresh for every exchange, so the animation always starts from an empty hive.
export function ConnectedMoment(props: Props & { visible: boolean }) {
  const { visible, ...moment } = props;
  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={props.onClose}>
      {visible && <Moment {...moment} />}
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface, alignItems: "center" },
  pill: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff", borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  hidden: { opacity: 0 },
  pillDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.interest },
  pillText: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted },
  hive: { marginTop: 28 },
  sides: { flexDirection: "row", justifyContent: "space-around", marginTop: 14 },
  side: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: palette.muted },
  spacer: { flex: 1 },
  message: { alignSelf: "stretch", paddingHorizontal: 26 },
  kickerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  kicker: { fontFamily: fonts.mono, fontSize: 12, color: palette.accent },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 30, letterSpacing: -0.8, color: palette.ink, marginTop: 8 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted, marginTop: 8 },
  private: { flexDirection: "row", gap: 8, marginTop: 12, padding: 11, borderRadius: 12, backgroundColor: "#f1f3f7" },
  privateText: { flex: 1, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: palette.inkSoft },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 5, paddingLeft: 8, paddingRight: 10 },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: palette.inkSoft },
  buttons: { gap: 8, marginTop: 16 },
  button: { height: 48, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: palette.accent },
  primaryText: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  ghost: { borderWidth: 1, borderColor: palette.line },
  ghostText: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
});
