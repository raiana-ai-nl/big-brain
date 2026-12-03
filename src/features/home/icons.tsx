import { Canvas, Circle, Group, Path, RoundedRect, Skia } from "@shopify/react-native-skia";
import { useMemo } from "react";

import { palette } from "@/features/onboarding/theme";

const ICON_PATHS = {
  home: "M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z",
  events: "M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z M14.5 8v1.5 M14.5 11.25v1.5 M14.5 14.5V16",
  matches: "M5.3 9a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0 M12.3 9a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0 M3.5 19c.6-3 2.6-4.6 5-4.6s4.4 1.6 5 4.6 M10.5 19c.6-3 2.6-4.6 5-4.6s4.4 1.6 5 4.6",
  connections: "M3.6 7a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0 M15.6 7a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0 M9.4 17a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0 M8.4 7h7.2 M7.1 9l3.2 5.6 M16.9 9l-3.2 5.6",
  meetings: "M6.5 5.5h11A2.5 2.5 0 0 1 20 8v9.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5V8a2.5 2.5 0 0 1 2.5-2.5z M4 10h16 M8.5 3.5v4 M15.5 3.5v4",
  me: "M8.2 8.5a3.8 3.8 0 1 0 7.6 0 3.8 3.8 0 1 0-7.6 0 M4.5 20.5c.9-4 3.9-6.2 7.5-6.2s6.6 2.2 7.5 6.2",
  qr: "M5.2 4h4.1a1.2 1.2 0 0 1 1.2 1.2v4.1a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 9.3V5.2A1.2 1.2 0 0 1 5.2 4z M14.7 4h4.1A1.2 1.2 0 0 1 20 5.2v4.1a1.2 1.2 0 0 1-1.2 1.2h-4.1a1.2 1.2 0 0 1-1.2-1.2V5.2A1.2 1.2 0 0 1 14.7 4z M5.2 13.5h4.1a1.2 1.2 0 0 1 1.2 1.2v4.1a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 18.8v-4.1a1.2 1.2 0 0 1 1.2-1.2z M13.5 13.5h3v3h-3z M18 18h2v2h-2z",
  close: "M6 6l12 12 M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7",
  network: "M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0 M3.4 7a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0 M17.4 7a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0 M4.4 18a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0 M16.4 18a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0 M6.3 8l3.6 2.6 M17.7 8l-3.6 2.6 M7.3 16.9l2.8-3 M16.7 16.9l-2.8-3",
  wifi: "M3.5 9.5a12 12 0 0 1 17 0 M6.5 12.7a7.5 7.5 0 0 1 11 0 M9.6 15.8a3.2 3.2 0 0 1 4.8 0 M11.2 19a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0",
  people: "M8.8 7.5a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0 M6.5 20c.7-3.4 2.8-5.2 5.5-5.2s4.8 1.8 5.5 5.2",
  chevron: "M9 5l7 7-7 7",
  lock: "M7 10.5h10a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5.5a2 2 0 0 1 2-2z M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5",
  upload: "M12 15V4 M7.5 8.5 12 4l4.5 4.5 M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14",
  pen: "M14.5 5.5l4 4L9 19H5v-4z M12.5 7.5l4 4",
  mic: "M9 6.5a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z M6 11.5a6 6 0 0 0 12 0 M12 17.5V21",
  pin: "M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z M9.6 9.8a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0",
  sparkle: "M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z",
  mail: "M5 6.5h14A1.5 1.5 0 0 1 20.5 8v8a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5z M4 7.5l8 6 8-6",
  linkedin: "M5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4z M8 10.5V16 M8 7.8v.2 M11.5 16v-5.5 M11.5 13c0-1.6 1-2.6 2.3-2.6s2.2.9 2.2 2.6V16",
  chat: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V16h.5A2.5 2.5 0 0 1 5 13.5z",
  send: "M12 19V6 M6.5 11.5 12 6l5.5 5.5",
  info: "M3.5 12a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0 M12 11v5.5 M12 7.8v.2",
  expand: "M15 4h5v5 M9 20H4v-5 M20 4l-6 6 M4 20l6-6",
} as const;

export type IconName = keyof typeof ICON_PATHS;

const VIEWBOX = 24;
const STROKE = 1.7;

// A line icon drawn from a 24×24 path, scaled to `size`.
export function Icon({ name, size = 20, color = palette.ink }: { name: IconName; size?: number; color?: string }) {
  const path = useMemo(() => Skia.Path.MakeFromSVGString(ICON_PATHS[name])!, [name]);
  const scale = size / VIEWBOX;
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale }]}>
        <Path path={path} style="stroke" strokeWidth={STROKE} strokeCap="round" strokeJoin="round" color={color} />
      </Group>
    </Canvas>
  );
}

const YELLOW = "#ffd166";

function SkillArt() {
  const check = useMemo(() => Skia.Path.MakeFromSVGString("M8 13.5l2 2 4-4.5")!, []);
  return (
    <>
      <RoundedRect x={3} y={5} width={18} height={13} r={3} color={palette.skill} />
      <RoundedRect x={3} y={5} width={18} height={4} r={2} color="#0d7a5e" />
      <Path path={check} style="stroke" strokeWidth={1.8} strokeCap="round" strokeJoin="round" color={palette.surface} />
      <Circle cx={18} cy={17} r={3.2} color={YELLOW} />
    </>
  );
}

function LanguageArt() {
  const back = useMemo(() => Skia.Path.MakeFromSVGString("M4 6.5A2.5 2.5 0 0 1 6.5 4h9A2.5 2.5 0 0 1 18 6.5v6a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V15A2.5 2.5 0 0 1 4 12.5z")!, []);
  const front = useMemo(() => Skia.Path.MakeFromSVGString("M10 9h9a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2v2.5l-3-2.5h-4a2 2 0 0 1-2-2z")!, []);
  return (
    <>
      <Path path={back} color={palette.interest} />
      <Path path={front} color="#c9b8f0" />
      <Circle cx={7.6} cy={9.6} r={1.1} color={palette.surface} />
      <Circle cx={11} cy={9.6} r={1.1} color={palette.surface} />
      <Circle cx={14.4} cy={9.6} r={1.1} color={palette.surface} />
    </>
  );
}

// A topic you care about: a star in the interest colour of the graph.
function InterestArt() {
  const star = useMemo(() => Skia.Path.MakeFromSVGString("M12 3l2.4 5.6 6.1.5-4.6 4 1.4 5.9L12 15.9 6.7 19l1.4-5.9-4.6-4 6.1-.5z")!, []);
  return (
    <>
      <Path path={star} color={palette.interest} />
      <Path path={star} style="stroke" strokeWidth={1.2} strokeJoin="round" color="#c9b8f0" />
      <Circle cx={18.5} cy={17.5} r={3} color={YELLOW} />
    </>
  );
}

const DUO_ART = { skill: SkillArt, interest: InterestArt, language: LanguageArt } as const;

export type DuoName = keyof typeof DUO_ART;

// An illustrated two-tone icon on a soft tile, for the reasons behind a match.
export function DuoIcon({ name, size = 30 }: { name: DuoName; size?: number }) {
  const Art = DUO_ART[name];
  const art = size * 0.73;
  return (
    <Canvas style={{ width: size, height: size }}>
      <RoundedRect x={0} y={0} width={size} height={size} r={size / 3} color="#f1f3f7" />
      <Group transform={[{ translateX: (size - art) / 2 }, { translateY: (size - art) / 2 }, { scale: art / VIEWBOX }]}>
        <Art />
      </Group>
    </Canvas>
  );
}
