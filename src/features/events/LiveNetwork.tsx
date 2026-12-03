import { Canvas, createPicture, PaintStyle, Picture, Skia, useClock, useFont, type SkFont } from "@shopify/react-native-skia";
import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useDerivedValue, useReducedMotion, useSharedValue } from "react-native-reanimated";

import { palette } from "@/features/onboarding/theme";

import type { EventStatus } from "./event-status";
import { buildNetwork, networkKeys, type NetLink, type NetNode, type Network } from "./network-model";

const MONO_FONT = require("@expo-google-fonts/jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf");
const POP_MS = 700;
const BURST_MS = 1600;
const LINK_FADE_MS = 900;
const RING_GROWTH = 22;
const LABEL_RISE = 10;
const EMPTY: Network = { nodes: [], links: [] };

type Props = { status: EventStatus | null; width: number; height: number; top: number; myInterests: string[] };

function grow(age: number): number {
  "worklet";
  if (age >= POP_MS) return 1;
  const k = Math.max(0, age / POP_MS) - 1;
  return 1 + 1.7 * k * k * k + 0.7 * k * k;
}

function draw(canvas: Parameters<Parameters<typeof createPicture>[0]>[0], nodes: NetNode[], links: NetLink[], t: number, still: boolean, font: SkFont | null) {
  "worklet";
  const fill = Skia.Paint();
  fill.setAntiAlias(true);
  const stroke = Skia.Paint();
  stroke.setAntiAlias(true);
  stroke.setStyle(PaintStyle.Stroke);
  const seconds = t / 1000;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    xs.push(still ? n.x : n.x + Math.sin(seconds * n.speed + n.phase) * n.amp);
    ys.push(still ? n.y : n.y + Math.cos(seconds * n.speed * 0.8 + n.phase) * n.amp * 0.6);
  }
  for (let i = 0; i < links.length; i++) {
    const l = links[i];
    const fade = l.born < 0 ? 1 : Math.min(1, Math.max(0, (t - l.born) / LINK_FADE_MS));
    stroke.setColor(Skia.Color(l.color));
    stroke.setAlphaf(l.alpha * fade);
    stroke.setStrokeWidth(l.width);
    canvas.drawLine(xs[l.a], ys[l.a], xs[l.b], ys[l.b], stroke);
  }
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const age = n.born < 0 ? POP_MS : t - n.born;
    const r = n.r * grow(age);
    if (r <= 0) continue;
    fill.setColor(Skia.Color("#ffffff"));
    canvas.drawCircle(xs[i], ys[i], r + 2, fill);
    fill.setColor(Skia.Color(n.color));
    canvas.drawCircle(xs[i], ys[i], r, fill);
    if (n.key === "you") {
      stroke.setColor(Skia.Color(palette.accent));
      stroke.setAlphaf(1);
      stroke.setStrokeWidth(1.4);
      stroke.setPathEffect(Skia.PathEffect.MakeDash([3, 3], 0));
      canvas.drawCircle(xs[i], ys[i], 13, stroke);
      stroke.setPathEffect(null);
    }
    if (n.born >= 0 && age < BURST_MS) {
      const k = age / BURST_MS;
      stroke.setColor(Skia.Color(palette.accent));
      stroke.setAlphaf(1 - k);
      stroke.setStrokeWidth(1.6);
      canvas.drawCircle(xs[i], ys[i], n.r + k * RING_GROWTH, stroke);
      if (font) {
        const text = `+ ${n.label}`;
        const w = font.measureText(text).width;
        fill.setColor(Skia.Color(palette.inkSoft));
        fill.setAlphaf(k < 0.7 ? 1 : (1 - k) / 0.3);
        canvas.drawText(text, xs[i] - w / 2, ys[i] - n.r - 8 - k * LABEL_RISE, fill, font);
        fill.setAlphaf(1);
      }
    }
  }
}

// The event's Big Brain, live: it drifts gently while nothing changes, and whatever a new update brings pops in
// with a green ring and a label. Drawn on the UI thread every frame.
export function LiveNetwork({ status, width, height, top, myInterests }: Props) {
  const clock = useClock();
  const font = useFont(MONO_FONT, 10);
  const still = useReducedMotion();
  const seen = useRef<Set<string>>(new Set());
  const network = useSharedValue<Network>(EMPTY);
  const interestsKey = myInterests.join("|");

  // New keys are born at the drawing clock's current time, so they pop in on the next frames.
  useEffect(() => {
    if (!status || width === 0) {
      network.set(EMPTY);
      return;
    }
    const built = buildNetwork(status, { width, height, top }, seen.current, clock.get(), interestsKey ? interestsKey.split("|") : []);
    seen.current = networkKeys(built);
    network.set(built);
  }, [status, width, height, top, interestsKey, clock, network]);

  const picture = useDerivedValue(() => {
    const t = clock.get();
    const { nodes, links } = network.get();
    return createPicture((canvas) => draw(canvas, nodes, links, t, still, font), { width, height });
  });

  return (
    <View style={[styles.box, { width, height }]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#eceff5" },
});
