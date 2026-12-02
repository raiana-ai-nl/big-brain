import { StyleSheet, View } from "react-native";

import { palette } from "@/features/onboarding/theme";

import { GrowingGraph } from "./GrowingGraph";
import { Bone, Shimmer } from "./Shimmer";

const HOME_CARD_WIDTH = 272;
const HOME_REASON_WIDTHS = ["88%", "72%", "80%"] as const;
const CHIP_WIDTHS = [[64, 92, 52], [78, 60]];
const LOADING_LABEL = "Loading matches";
const CARD_RADIUS = 22;

function CardTop({ fitSize }: { fitSize: number }) {
  return (
    <View style={styles.top}>
      <GrowingGraph />
      <View style={styles.who}>
        <Bone width={104} height={12} />
        <Bone width={64} height={9} />
      </View>
      <Bone width={fitSize * 1.5} height={fitSize} radius={8} />
    </View>
  );
}

function ButtonBones({ height }: { height: number }) {
  return (
    <View style={styles.buttons}>
      <Bone height={height} radius={14} style={styles.flex} />
      <Bone height={height} radius={14} style={styles.flex} />
    </View>
  );
}

function HomeCardSkeleton() {
  return (
    <Shimmer style={[styles.card, styles.homeCard]} radius={CARD_RADIUS}>
      <CardTop fitSize={22} />
      <View style={styles.reasons}>
        {HOME_REASON_WIDTHS.map((width) => (
          <View key={width} style={styles.reason}>
            <Bone width={28} height={28} radius={9} />
            <Bone width={width} height={11} />
          </View>
        ))}
      </View>
      <ButtonBones height={42} />
    </Shimmer>
  );
}

// Home's "Matches to review" while the first load runs: two cards in the shape of the real ones.
export function HomeMatchesSkeleton() {
  return (
    <View style={styles.homeRow} accessibilityRole="progressbar" accessibilityLabel={LOADING_LABEL}>
      <HomeCardSkeleton />
      <HomeCardSkeleton />
    </View>
  );
}

function ChipBones({ widths }: { widths: number[] }) {
  return (
    <View style={styles.group}>
      <Bone width={84} height={9} />
      <View style={styles.chips}>
        {widths.map((width, i) => (
          <Bone key={i} width={width} height={24} radius={999} />
        ))}
      </View>
    </View>
  );
}

function ReviewCardSkeleton() {
  return (
    <Shimmer style={styles.card} radius={CARD_RADIUS}>
      <CardTop fitSize={26} />
      {CHIP_WIDTHS.map((widths, i) => (
        <ChipBones key={i} widths={widths} />
      ))}
      <ButtonBones height={44} />
      <Bone width={72} height={10} />
    </Shimmer>
  );
}

// The Matches tab while the first load runs.
export function MatchesSkeleton() {
  return (
    <View style={styles.list} accessibilityRole="progressbar" accessibilityLabel={LOADING_LABEL}>
      <Bone width={44} height={9} style={styles.day} />
      <ReviewCardSkeleton />
      <ReviewCardSkeleton />
    </View>
  );
}

// A match's detail page while it loads: the fit, the shared graph growing, and what you share.
export function MatchDetailSkeleton() {
  return (
    <Shimmer style={styles.detail}>
      <View style={styles.detailHead} accessibilityRole="progressbar" accessibilityLabel="Loading match">
        <View style={styles.who}>
          <Bone width={96} height={48} radius={10} />
          <Bone width={132} height={10} />
        </View>
        <GrowingGraph />
      </View>
      <View style={styles.graphBox}>
        <GrowingGraph size={150} />
      </View>
      {CHIP_WIDTHS.map((widths, i) => (
        <ChipBones key={i} widths={widths} />
      ))}
      <Bone height={64} radius={16} />
    </Shimmer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: CARD_RADIUS,
    padding: 14,
    gap: 14,
    shadowColor: palette.ink,
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  homeCard: { width: HOME_CARD_WIDTH },
  homeRow: { flexDirection: "row", gap: 12, paddingHorizontal: 22, paddingBottom: 4, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  who: { flex: 1, gap: 7 },
  reasons: { gap: 10 },
  reason: { flexDirection: "row", alignItems: "center", gap: 10 },
  buttons: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  group: { gap: 8 },
  chips: { flexDirection: "row", gap: 6 },
  list: { paddingHorizontal: 22, gap: 12 },
  day: { marginTop: 20 },
  detail: { paddingHorizontal: 22, gap: 18, marginTop: 10 },
  detailHead: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  graphBox: { height: 236, borderRadius: 22, backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center" },
});
