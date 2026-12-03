import { Canvas, Circle, Group, Image, Mask, Path, Skia, useImage } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { useLoopClock } from "@/features/build-graph/pdf-scan/useLoopClock";
import { palette } from "@/features/onboarding/theme";

import { CELL_RADIUS, CELLS, DOTS, LOGO_SIZE, MIDDLE } from "./hive-cells";

const LOGO = require("../../../../assets/images/braive-mark.png");

type Props = {
  size: number;
  // 0 → 1 while the two halves build, each from its outer edge inwards.
  build: SharedValue<number>;
  // 0 → 1 as the green middle cell locks the halves together.
  lock: SharedValue<number>;
  // 0 → 1 as the whole logo, with its coloured dots, appears.
  reveal: SharedValue<number>;
};

const CELL_GROW = 0.14;
const MIDDLE_COLUMN = 2;
const COVER = 1.16;
const DOT_COVER = 12;
const SWAP_DOTS = 10;
const SWAP_LOOP_SECONDS = 1.25;
const SWAP_COLORS = [palette.person, palette.interest, palette.company, palette.school];

type Cell = { x: number; y: number; start: number };

// When each cell starts to grow: the two halves in step, outer cells first; cells in the middle column last.
function timedCells(): { cells: Cell[]; middle: { x: number; y: number } } {
  const middle = CELLS.reduce((best, c) => (Math.hypot(c[0] - MIDDLE.x, c[1] - MIDDLE.y) < Math.hypot(best[0] - MIDDLE.x, best[1] - MIDDLE.y) ? c : best));
  const rest = CELLS.filter((c) => c !== middle);
  const left = rest.filter((c) => c[0] < MIDDLE.x - MIDDLE_COLUMN).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const right = rest.filter((c) => c[0] > MIDDLE.x + MIDDLE_COLUMN).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const column = rest.filter((c) => Math.abs(c[0] - MIDDLE.x) <= MIDDLE_COLUMN);
  const spread = (list: (readonly [number, number])[], from: number, to: number) =>
    list.map(([x, y], i) => ({ x, y, start: from + (to - from) * (list.length > 1 ? i / (list.length - 1) : 0) }));
  return { cells: [...spread(left, 0, 1 - CELL_GROW), ...spread(right, 0, 1 - CELL_GROW), ...spread(column, 1 - CELL_GROW, 1 - CELL_GROW)], middle: { x: middle[0], y: middle[1] } };
}

function hexagon(builder: ReturnType<typeof Skia.PathBuilder.Make>, x: number, y: number, radius: number) {
  "worklet";
  for (let k = 0; k < 6; k++) {
    const angle = (Math.PI / 180) * (30 + 60 * k);
    const px = x + radius * Math.cos(angle);
    const py = y + radius * Math.sin(angle);
    if (k === 0) builder.moveTo(px, py);
    else builder.lineTo(px, py);
  }
  builder.close();
}

function grown(progress: number): number {
  "worklet";
  if (progress <= 0) return 0;
  const p = Math.min(1, progress);
  return 0.55 + 0.45 * (1 - (1 - p) ** 3) + 0.08 * Math.sin(p * Math.PI);
}

// The Braive logo building itself: your half from the left, theirs from the right, cut out of the real logo image one
// hexagon at a time. Dots fly between the halves while they build; the green cell joins them; then the dots appear.
export function HiveBuild({ size, build, lock, reveal }: Props) {
  const image = useImage(LOGO);
  const scale = size / LOGO_SIZE;
  const radius = CELL_RADIUS * scale * COVER;
  const { cells, middle } = useMemo(() => {
    const timed = timedCells();
    return { cells: timed.cells.map((c) => ({ x: c.x * scale, y: c.y * scale, start: c.start })), middle: { x: timed.middle.x * scale, y: timed.middle.y * scale } };
  }, [scale]);
  const dots = useMemo(() => DOTS.map((d) => ({ x: d.x * scale, y: d.y * scale })), [scale]);
  const clock = useLoopClock(SWAP_LOOP_SECONDS);

  const cellsPath = useDerivedValue(() => {
    const builder = Skia.PathBuilder.Make();
    const b = build.get();
    for (const cell of cells) {
      const k = grown((b - cell.start) / CELL_GROW);
      if (k > 0) hexagon(builder, cell.x, cell.y, radius * k);
    }
    return builder.build();
  });
  const middlePath = useDerivedValue(() => {
    const builder = Skia.PathBuilder.Make();
    const l = lock.get();
    const k = l <= 0 ? 0 : (1 - (1 - l) ** 3) * (1 + 0.25 * Math.sin(l * Math.PI));
    if (k > 0) hexagon(builder, middle.x, middle.y, radius * k);
    return builder.build();
  });
  const ringRadius = useDerivedValue(() => radius + (size * 0.5 - radius) * (1 - (1 - reveal.get()) ** 3));
  const ringOpacity = useDerivedValue(() => {
    const r = reveal.get();
    return r > 0 && r < 1 ? 0.55 * (1 - r) : 0;
  });

  return (
    <Canvas style={{ width: size, height: size }}>
      <Mask
        mode="luminance"
        mask={
          <Group>
            <Path path={cellsPath} color="white" />
            <Path path={middlePath} color="white" />
            {dots.map((d, i) => (
              <Circle key={i} cx={d.x} cy={d.y} r={DOT_COVER * scale} color="black" />
            ))}
          </Group>
        }
      >
        <Image image={image} x={0} y={0} width={size} height={size} fit="contain" />
      </Mask>
      <Image image={image} x={0} y={0} width={size} height={size} fit="contain" opacity={reveal} />
      <Circle cx={middle.x} cy={middle.y} r={ringRadius} style="stroke" strokeWidth={2.5} color={palette.skill} opacity={ringOpacity} />
      {Array.from({ length: SWAP_DOTS }, (_, index) => (
        <SwapDot key={index} index={index} color={SWAP_COLORS[index % SWAP_COLORS.length]} size={size} middleY={middle.y} build={build} clock={clock} />
      ))}
    </Canvas>
  );
}

type SwapDotProps = { index: number; color: string; size: number; middleY: number; build: SharedValue<number>; clock: SharedValue<number> };

// One of the dots crossing between the halves while the graphs swap, half of them each way.
function SwapDot({ index, color, size, middleY, build, clock }: SwapDotProps) {
  const rightwards = index % 2 === 0;
  const from = size * 0.2;
  const to = size * 0.8;
  const local = useDerivedValue(() => (clock.get() / SWAP_LOOP_SECONDS + index / SWAP_DOTS) % 1);
  const cx = useDerivedValue(() => (rightwards ? from + (to - from) * local.get() : to - (to - from) * local.get()));
  const opacity = useDerivedValue(() => {
    const b = build.get();
    return b > 0.02 && b < 0.97 ? 0.9 * Math.sin(local.get() * Math.PI) : 0;
  });
  return <Circle cx={cx} cy={middleY + (rightwards ? -8 : 8)} r={3} color={color} opacity={opacity} />;
}
