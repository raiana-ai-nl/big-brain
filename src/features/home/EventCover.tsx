import { BlurMask, Canvas, Circle, Group, LinearGradient, Oval, RadialGradient, Rect, RoundedRect, Text, useFont, vec } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet } from "react-native";

import { mulberry32 } from "@/features/onboarding/brain/brain-shape";

import type { EventCover as CoverKind } from "./events";

type Size = { width: number; height: number };
type Person = { x: number; y: number; scale: number };

const TITLE_FONT = require("@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf");
const BOKEH_TONES = ["#f7c873", "#ffd9a0", "#6aa8ff", "#f08a5d", "#ffffff"];
const BOKEH_COUNT = 16;
const HEAD_RADIUS = 6.2;

function crowd(width: number, top: number, rows: number, seed: number): Person[] {
  const random = mulberry32(seed);
  const people: Person[] = [];
  for (let row = 0; row < rows; row++) {
    const scale = 1 + row * 0.28;
    for (let x = -8; x < width + 8; x += 15 + random() * 9) people.push({ x: x + random() * 6, y: top + row * 18, scale });
  }
  return people;
}

function Crowd({ people, color }: { people: Person[]; color: string }) {
  return (
    <Group>
      <BlurMask blur={1.2} style="normal" />
      {people.map((p, i) => {
        const head = HEAD_RADIUS * p.scale;
        const body = 13 * p.scale;
        return (
          <Group key={i}>
            <Circle cx={p.x} cy={p.y - head * 1.1} r={head} color={color} />
            <Oval x={p.x - body} y={p.y + 10 * p.scale - body} width={body * 2} height={body * 2} color={color} />
          </Group>
        );
      })}
    </Group>
  );
}

function StageScene({ width, height, title }: Size & { title: string }) {
  const font = useFont(TITLE_FONT, 13);
  const bokeh = useMemo(() => {
    const random = mulberry32(4);
    return Array.from({ length: BOKEH_COUNT }, (_, i) => ({
      x: random() * width,
      y: 20 + random() * height * 0.42,
      r: 4 + random() * 9,
      color: BOKEH_TONES[i % BOKEH_TONES.length],
      opacity: 0.35 + random() * 0.5,
    }));
  }, [width, height]);
  const people = useMemo(() => crowd(width, height * 0.71, 4, 4), [width, height]);
  const screenWidth = width * 0.5;
  const titleWidth = font ? font.measureText(title.toUpperCase()).width : 0;
  return (
    <>
      <Rect x={0} y={0} width={width} height={height} color="#141a2a" />
      <Rect x={0} y={0} width={width} height={height}>
        <RadialGradient c={vec(width / 2, height * 0.3)} r={width * 0.75} colors={["rgba(242,178,92,0.95)", "rgba(184,87,47,0.55)", "rgba(18,24,38,0)"]} positions={[0, 0.35, 1]} />
      </Rect>
      <Group opacity={0.85}>
        <BlurMask blur={5} style="normal" />
        {bokeh.map((b, i) => (
          <Circle key={i} cx={b.x} cy={b.y} r={b.r} color={b.color} opacity={b.opacity} />
        ))}
      </Group>
      <RoundedRect x={(width - screenWidth) / 2} y={height * 0.27} width={screenWidth} height={height * 0.24} r={3} color="rgba(14,19,34,0.85)" />
      {font && <Text x={(width - titleWidth) / 2} y={height * 0.4} text={title.toUpperCase()} font={font} color="#fbfbfd" />}
      <Rect x={0} y={height * 0.57} width={width} height={6} color="#2a2230" />
      <Crowd people={people} color="#0b0f18" />
    </>
  );
}

function HallScene({ width, height }: Size) {
  const people = useMemo(() => crowd(width, height * 0.75, 3, 9), [width, height]);
  const columns = 6;
  const paneWidth = (width - 16) / columns - 6;
  const stands: [number, string][] = [
    [0.08, "#d98a2b"],
    [0.41, "#12a07c"],
    [0.72, "#3f6fdc"],
  ];
  return (
    <>
      <Rect x={0} y={0} width={width} height={height} color="#cfd8e4" />
      <Group>
        <BlurMask blur={1.4} style="normal" />
        {Array.from({ length: columns * 3 }, (_, i) => {
          const c = i % columns;
          const r = Math.floor(i / columns);
          return <Rect key={i} x={8 + c * (paneWidth + 6)} y={18 + r * 34} width={paneWidth} height={28} color="#f4f8fd" opacity={0.9 - r * 0.15} />;
        })}
      </Group>
      <Rect x={0} y={height * 0.49} width={width} height={height * 0.51} color="#b9c3d1" />
      {stands.map(([share, color]) => (
        <Group key={color}>
          <RoundedRect x={width * share} y={height * 0.43} width={width * 0.22} height={42} r={2} color="#eef2f7" />
          <Rect x={width * share} y={height * 0.405} width={width * 0.22} height={9} color={color} />
        </Group>
      ))}
      <Crowd people={people} color="#56627a" />
    </>
  );
}

// The event's cover. Real events will use the organiser's photo; until then these drawn scenes stand in.
export function EventCover({ kind, title, width, height }: Size & { kind: CoverKind; title: string }) {
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {kind === "stage" ? <StageScene width={width} height={height} title={title} /> : <HallScene width={width} height={height} />}
      <Rect x={0} y={height * 0.54} width={width} height={height * 0.46}>
        <LinearGradient start={vec(0, height * 0.54)} end={vec(0, height)} colors={["rgba(18,24,38,0)", "rgba(18,24,38,0.62)"]} />
      </Rect>
    </Canvas>
  );
}
