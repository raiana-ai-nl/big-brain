import { Circle, Group, LinearGradient, Path, RoundedRect, Shadow, Skia, Text, vec, type SkFont } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { cue, ease } from "@/features/onboarding/story-clock";
import { palette } from "@/features/onboarding/theme";

import {
  AVATAR,
  ENTITY_RADIUS,
  HEADLINE_BAR,
  NAME_BAR,
  PAGE,
  PDF_TAG,
  PERSON,
  PERSON_SCANNED_AT,
  ROW_HEIGHT,
  ROW_LEFT,
  SCAN,
  TIMING,
  type PdfRow,
} from "./geometry";

type TimeProps = { time: SharedValue<number> };

const ROW_HIGHLIGHT = 0.25;
const NODE_FADE = 0.2;
const START_SCALE = 0.45;
const PERSON_START_SCALE = 0.6;
const SCAN_FADE = 0.2;
const SCAN_GLOW = 18;
const SCAN_INSET = 8;
const PAGE_SHADOW = "rgba(18, 24, 38, 0.10)";
const GLOW_CLEAR = "rgba(220, 243, 236, 0)";
const PERSON_INITIAL = "A";
const PDF_LABEL = "PDF";

function useTravel(time: SharedValue<number>, start: number, from: { x: number; y: number }, to: { x: number; y: number }, startScale: number) {
  return useDerivedValue(() => {
    const progress = cue(time.value, start, TIMING.travel, ease.smooth);
    const remaining = 1 - progress;
    return [
      { translateX: (from.x - to.x) * remaining },
      { translateY: (from.y - to.y) * remaining },
      { scale: startScale + (1 - startScale) * progress },
    ];
  });
}

function PageRow({ time, row }: TimeProps & { row: PdfRow }) {
  const highlight = useDerivedValue(() => cue(time.value, row.scannedAt, ROW_HIGHLIGHT));
  const y = row.y - ROW_HEIGHT / 2;
  return (
    <Group>
      <RoundedRect x={ROW_LEFT} y={y} width={row.width} height={ROW_HEIGHT} r={2.5} color={palette.line} />
      <RoundedRect x={ROW_LEFT} y={y} width={row.width} height={ROW_HEIGHT} r={2.5} color={row.color} opacity={highlight} />
    </Group>
  );
}

function PdfTag({ font }: { font: SkFont | null }) {
  const labelWidth = font ? font.measureText(PDF_LABEL).width : 0;
  return (
    <Group>
      <RoundedRect x={PDF_TAG.x} y={PDF_TAG.y} width={PDF_TAG.width} height={PDF_TAG.height} r={PDF_TAG.radius} color={palette.school} />
      {font && (
        <Text x={PDF_TAG.x + (PDF_TAG.width - labelWidth) / 2} y={PDF_TAG.y + 8.6} text={PDF_LABEL} font={font} color={palette.surface} />
      )}
    </Group>
  );
}

export function PdfPage({ time, rows, tagFont }: TimeProps & { rows: PdfRow[]; tagFont: SkFont | null }) {
  return (
    <Group>
      <RoundedRect x={PAGE.x} y={PAGE.y} width={PAGE.width} height={PAGE.height} r={PAGE.radius} color={palette.surface}>
        <Shadow dx={0} dy={6} blur={14} color={PAGE_SHADOW} />
      </RoundedRect>
      <RoundedRect x={PAGE.x} y={PAGE.y} width={PAGE.width} height={PAGE.height} r={PAGE.radius} color={palette.line} style="stroke" strokeWidth={1} />
      <Circle cx={AVATAR.x} cy={AVATAR.y} r={AVATAR.radius} color={palette.person} opacity={0.22} />
      <RoundedRect x={NAME_BAR.x} y={NAME_BAR.y} width={NAME_BAR.width} height={NAME_BAR.height} r={3} color={palette.ink} opacity={0.85} />
      <RoundedRect x={HEADLINE_BAR.x} y={HEADLINE_BAR.y} width={HEADLINE_BAR.width} height={HEADLINE_BAR.height} r={2} color={palette.muted} opacity={0.5} />
      {rows.map((row) => (
        <PageRow key={row.y} time={time} row={row} />
      ))}
      <PdfTag font={tagFont} />
    </Group>
  );
}

export function ScanLine({ time }: TimeProps) {
  const scanEnd = TIMING.scanStart + TIMING.scanDuration;
  const transform = useDerivedValue(() => [
    { translateY: SCAN.top + (SCAN.bottom - SCAN.top) * cue(time.value, TIMING.scanStart, TIMING.scanDuration, ease.linear) },
  ]);
  const opacity = useDerivedValue(() => cue(time.value, TIMING.scanStart, SCAN_FADE) * (1 - cue(time.value, scanEnd - SCAN_FADE, SCAN_FADE)));
  const left = PAGE.x + SCAN_INSET;
  const width = PAGE.width - SCAN_INSET * 2;
  return (
    <Group transform={transform} opacity={opacity}>
      <RoundedRect x={left} y={-SCAN_GLOW} width={width} height={SCAN_GLOW} r={2}>
        <LinearGradient start={vec(0, -SCAN_GLOW)} end={vec(0, 0)} colors={[GLOW_CLEAR, palette.accentSoft]} />
      </RoundedRect>
      <RoundedRect x={left} y={-1} width={width} height={2} r={1} color={palette.accent} />
    </Group>
  );
}

export function GraphEdge({ time, row }: TimeProps & { row: PdfRow }) {
  const path = Skia.Path.MakeFromSVGString(`M${PERSON.x} ${PERSON.y} L${row.target.x} ${row.target.y}`)!;
  const end = useDerivedValue(() => cue(time.value, row.scannedAt + TIMING.edgeDelay, TIMING.edgeDraw));
  return <Path path={path} style="stroke" strokeWidth={1.3} color={palette.ink} opacity={0.22} start={0} end={end} />;
}

export function EntityNode({ time, row }: TimeProps & { row: PdfRow }) {
  const from = { x: ROW_LEFT + row.width, y: row.y };
  const transform = useTravel(time, row.scannedAt, from, row.target, START_SCALE);
  const opacity = useDerivedValue(() => cue(time.value, row.scannedAt, NODE_FADE));
  return (
    <Group transform={transform} origin={vec(row.target.x, row.target.y)} opacity={opacity}>
      <Circle cx={row.target.x} cy={row.target.y} r={ENTITY_RADIUS + 4} color={row.color} opacity={0.16} />
      <Circle cx={row.target.x} cy={row.target.y} r={ENTITY_RADIUS} color={row.color} />
    </Group>
  );
}

export function PersonNode({ time, font }: TimeProps & { font: SkFont | null }) {
  const transform = useTravel(time, PERSON_SCANNED_AT, AVATAR, PERSON, PERSON_START_SCALE);
  const opacity = useDerivedValue(() => cue(time.value, PERSON_SCANNED_AT, NODE_FADE));
  const initialWidth = font ? font.measureText(PERSON_INITIAL).width : 0;
  return (
    <Group transform={transform} origin={vec(PERSON.x, PERSON.y)} opacity={opacity}>
      <Circle cx={PERSON.x} cy={PERSON.y} r={PERSON.radius + 7} color={palette.person} opacity={0.12} />
      <Circle cx={PERSON.x} cy={PERSON.y} r={PERSON.radius} color={palette.person} />
      {font && <Text x={PERSON.x - initialWidth / 2} y={PERSON.y + 4.6} text={PERSON_INITIAL} font={font} color={palette.surface} />}
    </Group>
  );
}
