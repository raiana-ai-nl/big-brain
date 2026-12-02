import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

import { fonts, palette } from "@/features/onboarding/theme";
import { brainLinks, sampleBrain } from "@/features/onboarding/brain/brain-shape";
import { BRAIN_LINK, BRAIN_SEED, BRAIN_SPACING, type StageSize } from "@/features/onboarding/story-two/layout";

type OfflineScreenProps = { retrying: boolean; onRetry: () => void; onDashboard: () => void };

const DOT_RADIUS = 2.6;
const DOT_COLOR = "#c3c8d3";
const LINK_COLOR = "#d6dae2";
const FADED = 0.45;
const BRAIN_SHARE = 0.32;
const NO_BREAK_HYPHEN = "\u2011";

function FadedBrain({ stage }: { stage: StageSize }) {
  const paths = useMemo(() => {
    const unit = Math.min(stage.width, stage.height) * BRAIN_SHARE;
    const brain = sampleBrain(BRAIN_SEED, BRAIN_SPACING);
    const points = brain.map((p) => ({ x: stage.width / 2 + p.x * unit, y: stage.height / 2 + p.y * unit }));
    const dots = Skia.PathBuilder.Make();
    points.forEach((dot) => dots.addCircle(dot.x, dot.y, DOT_RADIUS));
    const links = Skia.PathBuilder.Make();
    brainLinks(brain, BRAIN_LINK).forEach(([a, b]) => {
      links.moveTo(points[a].x, points[a].y);
      links.lineTo(points[b].x, points[b].y);
    });
    return { dots: dots.detach(), links: links.detach() };
  }, [stage]);
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Path path={paths.links} style="stroke" strokeWidth={0.8} color={LINK_COLOR} opacity={FADED} />
      <Path path={paths.dots} color={DOT_COLOR} opacity={FADED} />
    </Canvas>
  );
}

// Shown instead of the join animation when the Big Brain can't be reached: it only lives on the event's network.
export function OfflineScreen({ retrying, onRetry, onDashboard }: OfflineScreenProps) {
  const [stage, setStage] = useState<StageSize | null>(null);
  const measure = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStage({ width, height });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.stage} onLayout={measure}>
        {stage && <FadedBrain stage={stage} />}
      </View>
      <View style={styles.text}>
        <View style={styles.badge}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>Big Brain offline</Text>
        </View>
        <Text style={styles.title}>{`Connect to the event's Wi${NO_BREAK_HYPHEN}Fi`}</Text>
        <Text style={styles.body}>
          The Big Brain lives on the event&apos;s network. Join the event Wi-Fi on this phone, then try again. Your graph stays saved here.
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable style={styles.primary} onPress={onDashboard} accessibilityRole="button">
          <Text style={styles.primaryText}>Go to my dashboard</Text>
        </Pressable>
        <Pressable onPress={onRetry} disabled={retrying} hitSlop={8} accessibilityRole="button" style={styles.retry}>
          {retrying ? <ActivityIndicator color={palette.muted} /> : <Text style={styles.retryText}>Try again</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  stage: { flex: 1 },
  text: { gap: 10, marginBottom: 24 },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  badgeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.muted },
  badgeText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.muted },
  title: { fontFamily: fonts.display, fontSize: 26, color: palette.ink },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: palette.inkSoft },
  actions: { gap: 12 },
  primary: { height: 50, borderRadius: 14, backgroundColor: palette.ink, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.surface },
  retry: { height: 24, alignItems: "center", justifyContent: "center" },
  retryText: { fontFamily: fonts.body, fontSize: 14, color: palette.muted },
});
