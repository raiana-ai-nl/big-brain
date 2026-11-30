import { Canvas, Group, Path, Skia, useFont, vec, type SkPath } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { cue } from "../story-clock";
import { palette } from "../theme";
import { Agent, Comparison, FocusVeil, MatchNode, MatchSegment, PathNode, YouNode, type Point } from "./canvas-parts";
import { AGENT_STAGGER, COMPARISONS, CUE, MATCH_SCORE, PUSH_DROP, PUSH_MOVE, PUSH_SHRINK } from "./cues";
import { buildMatchGraph, type GraphNode } from "./graph";

type MatchCanvasProps = {
  time: SharedValue<number>;
  width: number;
  height: number;
};

const LABEL_FONT = require("@expo-google-fonts/jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf");
const LABEL_SIZE = 9.5;
const PERSON_RADIUS = 3.4;
const ENTITY_RADIUS = 2.1;
const ENTITY_OPACITY = 0.55;
const LINK_OPACITY = 0.14;

function project(node: GraphNode, width: number, height: number): Point {
  const unit = Math.min(width / 2.3, height / 1.9);
  return { x: width / 2 + (node.x + 0.05) * unit, y: height / 2 + (node.y - 0.04) * unit };
}

function dotsPath(points: Point[], radius: number): SkPath {
  const builder = Skia.PathBuilder.Make();
  points.forEach((p) => builder.addCircle(p.x, p.y, radius));
  return builder.detach();
}

function linksPath(pairs: [Point, Point][]): SkPath {
  const builder = Skia.PathBuilder.Make();
  pairs.forEach(([a, b]) => {
    builder.moveTo(a.x, a.y);
    builder.lineTo(b.x, b.y);
  });
  return builder.detach();
}

function groupByColor(nodes: GraphNode[], positions: Point[], person: boolean, skip: number) {
  const groups = new Map<string, Point[]>();
  nodes.forEach((node, i) => {
    if (node.person !== person || i === skip) return;
    groups.set(node.color, [...(groups.get(node.color) ?? []), positions[i]]);
  });
  return [...groups.entries()];
}

function useScene(width: number, height: number) {
  const graph = useMemo(() => buildMatchGraph(), []);
  return useMemo(() => {
    const positions = graph.nodes.map((node) => project(node, width, height));
    return {
      graph,
      positions,
      links: linksPath(graph.links.map(([a, b]) => [positions[a], positions[b]])),
      people: groupByColor(graph.nodes, positions, true, graph.you).map(([color, points]) => ({ color, path: dotsPath(points, PERSON_RADIUS) })),
      entities: groupByColor(graph.nodes, positions, false, graph.you).map(([color, points]) => ({ color, path: dotsPath(points, ENTITY_RADIUS) })),
      walks: graph.agentWalks.map((walk) => walk.map((i) => positions[i])),
    };
  }, [graph, width, height]);
}

export function MatchCanvas({ time, width, height }: MatchCanvasProps) {
  const font = useFont(LABEL_FONT, LABEL_SIZE);
  const scene = useScene(width, height);
  const { graph, positions } = scene;
  const brainOpacity = useDerivedValue(() => cue(time.value, CUE.brain, 0.6));
  const makeRoom = useDerivedValue(() => [
    { translateY: height * PUSH_DROP * cue(time.value, CUE.push, PUSH_MOVE) },
    { scale: 1 - PUSH_SHRINK * cue(time.value, CUE.push, PUSH_MOVE) },
  ]);
  const origin = vec(width / 2, height / 2);
  const segments = graph.matchPath.length - 1;

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group transform={makeRoom} origin={origin}>
        <Group opacity={brainOpacity}>
          <Path path={scene.links} style="stroke" strokeWidth={0.9} color={palette.ink} opacity={LINK_OPACITY} />
          {scene.entities.map(({ color, path }) => (
            <Path key={`entity-${color}`} path={path} color={color} opacity={ENTITY_OPACITY} />
          ))}
          {scene.people.map(({ color, path }) => (
            <Path key={`person-${color}`} path={path} color={color} opacity={0.95} />
          ))}
        </Group>
        {COMPARISONS.map((comparison, i) => (
          <Comparison
            key={`compare-${i}`}
            time={time}
            from={positions[graph.you]}
            to={positions[graph.compared[i]]}
            at={comparison.at}
            score={comparison.score}
            font={font}
          />
        ))}
        {scene.walks.map((points, i) => (
          <Agent key={`agent-${i}`} time={time} points={points} offset={i * AGENT_STAGGER} />
        ))}
      </Group>
      <FocusVeil time={time} width={width} height={height} />
      <Group transform={makeRoom} origin={origin}>
        {graph.matchPath.slice(0, -1).map((node, i) => (
          <MatchSegment key={`segment-${i}`} time={time} from={positions[node]} to={positions[graph.matchPath[i + 1]]} index={i} segments={segments} />
        ))}
        {graph.matchPath.slice(1, -1).map((node) => (
          <PathNode key={`path-${node}`} time={time} at={positions[node]} color={graph.nodes[node].color} />
        ))}
        <MatchNode time={time} at={positions[graph.match]} you={positions[graph.you]} font={font} score={MATCH_SCORE} />
        <YouNode time={time} at={positions[graph.you]} font={font} />
      </Group>
    </Canvas>
  );
}
