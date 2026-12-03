import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { joinBigBrain } from "@/features/big-brain/device";
import { syncGraph } from "@/features/big-brain/sync";
import type { DashboardGraph } from "@/features/dashboard/load-graph";
import { cue } from "@/features/onboarding/story-clock";
import { fonts, palette } from "@/features/onboarding/theme";
import type { StageSize } from "@/features/onboarding/story-two/layout";

import { JoinCanvas } from "./JoinCanvas";
import { buildJoinLayout, PERSON_RADIUS } from "./join-layout";
import { CUE, SCRAMBLE_SECONDS } from "./join-timeline";
import { useJoinClock } from "./useJoinClock";
import { useScrambledText } from "./useScrambledText";

type JoinFlowProps = { graph: DashboardGraph; anonId: string; title?: string; onClose: (joined: boolean) => void };
type Outcome = { status: "pending" } | { status: "ok" } | { status: "failed"; message: string };

const NAME_GAP = 10;
const DEFAULT_TITLE = "Joining the Big Brain";
const JOIN_TIMEOUT_MS = 15000;
const TIMEOUT_MESSAGE = "The Big Brain didn't answer. Check that this phone is on the event's network and try again.";
const NAME_WIDTH = 200;

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function joinAndSync(personId: string): Promise<void> {
  const device = await joinBigBrain(personId);
  await syncGraph(device.id);
}

function withTimeout(work: Promise<void>): Promise<void> {
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(TIMEOUT_MESSAGE)), JOIN_TIMEOUT_MS));
  return Promise.race([work, timeout]);
}

function useJoin(personId: string): Outcome {
  const [outcome, setOutcome] = useState<Outcome>({ status: "pending" });
  useEffect(() => {
    let active = true;
    withTimeout(joinAndSync(personId))
      .then(() => active && setOutcome({ status: "ok" }))
      .catch((error) => active && setOutcome({ status: "failed", message: errorMessage(error) }));
    return () => {
      active = false;
    };
  }, [personId]);
  return outcome;
}

function Check() {
  return (
    <View style={styles.check}>
      <Text style={styles.checkMark}>✓</Text>
    </View>
  );
}

function JoinRun({ graph, anonId, title = DEFAULT_TITLE, onClose, onRetry }: JoinFlowProps & { onRetry: () => void }) {
  const [stage, setStage] = useState<StageSize | null>(null);
  const personName = graph.nodes[0]?.title ?? "";
  const kinds = useMemo(() => graph.nodes.slice(1).map((node) => node.kind), [graph]);
  const layout = useMemo(() => (stage ? buildJoinLayout(stage, kinds) : null), [stage, kinds]);
  const outcome = useJoin(graph.personId);
  const { time, anonStarted, finished } = useJoinClock(outcome.status === "ok", CUE.anon);
  const name = useScrambledText(personName, anonId, anonStarted, SCRAMBLE_SECONDS);

  const nameStyle = useAnimatedStyle(() => ({ opacity: cue(time.value, CUE.anon, 0.3) * (1 - cue(time.value, CUE.flow, 0.3)) }));
  const headStyle = useAnimatedStyle(() => ({ opacity: 1 - cue(time.value, CUE.done, 0.4) }));
  const busyStyle = useAnimatedStyle(() => ({ opacity: 1 - cue(time.value, CUE.done, 0.3) }));
  const resultStyle = useAnimatedStyle(() => {
    const shown = cue(time.value, CUE.done, 0.5);
    return { opacity: shown, transform: [{ translateY: 12 * (1 - shown) }] };
  });

  const measure = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStage({ width, height });
  };

  const nameTop = layout ? layout.lifted.centre.y + PERSON_RADIUS * layout.lifted.scale + NAME_GAP : 0;
  const failed = outcome.status === "failed";

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.head, headStyle]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>Your name stays on this phone.</Text>
      </Animated.View>

      <View style={styles.stage} onLayout={measure}>
        {layout && <JoinCanvas time={time} layout={layout} />}
        {layout && (
          <Animated.View style={[styles.name, { top: nameTop, left: (stage?.width ?? 0) / 2 - NAME_WIDTH / 2 }, nameStyle]}>
            <Text style={styles.nameText}>{name}</Text>
          </Animated.View>
        )}
      </View>

      <View style={styles.bottom}>
        {failed ? (
          <View style={styles.failure}>
            <Text style={styles.failureTitle}>{"We couldn't reach the Big Brain"}</Text>
            <Text style={styles.failureBody}>{outcome.message}</Text>
            <Pressable style={styles.primary} onPress={onRetry} accessibilityRole="button">
              <Text style={styles.primaryText}>Try again</Text>
            </Pressable>
            <Pressable onPress={() => onClose(false)} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>Back to my graph</Text>
            </Pressable>
          </View>
        ) : finished ? null : (
          <Animated.View style={[styles.primary, styles.busy, busyStyle]}>
            <ActivityIndicator color={palette.surface} />
            <Text style={styles.primaryText}>Joining</Text>
          </Animated.View>
        )}
        {!failed && (
          <Animated.View style={[styles.result, resultStyle]} pointerEvents={finished ? "auto" : "none"}>
            <View style={styles.resultHead}>
              <Check />
              <Text style={styles.resultTitle}>{"You're in the Big Brain"}</Text>
            </View>
            <Text style={styles.resultBody}>
              {"Our agents now compare your graph with everyone here. We'll send you a notification when there's someone worth meeting, so your network grows."}
            </Text>
            <Text style={styles.anon}>{`Shared as ${anonId}`}</Text>
            <Pressable style={styles.secondary} onPress={() => onClose(true)} accessibilityRole="button">
              <Text style={styles.secondaryText}>Done</Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

// "Join Big Brain" and "Sync again": registers the phone, pushes the graph, and shows it flying into the Big Brain.
export function JoinFlow(props: JoinFlowProps) {
  const [attempt, setAttempt] = useState(0);
  return <JoinRun key={attempt} {...props} onRetry={() => setAttempt(attempt + 1)} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  head: { alignItems: "center", gap: 6 },
  title: { fontFamily: fonts.display, fontSize: 26, color: palette.ink, textAlign: "center" },
  sub: { fontFamily: fonts.body, fontSize: 14, color: palette.muted, textAlign: "center" },
  stage: { flex: 1, marginVertical: 12 },
  name: { position: "absolute", width: NAME_WIDTH, alignItems: "center" },
  nameText: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: palette.ink,
    backgroundColor: palette.surface,
    borderRadius: 6,
    overflow: "hidden",
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  bottom: { minHeight: 200, justifyContent: "flex-end" },
  primary: { height: 50, borderRadius: 14, backgroundColor: palette.ink, alignItems: "center", justifyContent: "center" },
  busy: { flexDirection: "row", gap: 10, opacity: 0.9 },
  primaryText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.surface },
  result: { position: "absolute", left: 0, right: 0, bottom: 0, gap: 10 },
  resultHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  check: { width: 28, height: 28, borderRadius: 14, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  checkMark: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  resultTitle: { fontFamily: fonts.display, fontSize: 22, color: palette.ink },
  resultBody: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: palette.inkSoft },
  anon: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted },
  secondary: { marginTop: 4, height: 50, borderRadius: 14, borderWidth: 1, borderColor: palette.line, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  failure: { gap: 10 },
  failureTitle: { fontFamily: fonts.display, fontSize: 20, color: palette.ink },
  failureBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: palette.muted },
  link: { fontFamily: fonts.body, fontSize: 14, color: palette.muted, textAlign: "center", marginTop: 4 },
});
