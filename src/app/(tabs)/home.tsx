import { View } from "react-native";

import { HomeScreen } from "@/features/home/HomeScreen";
import { useOwnGraph } from "@/features/home/useOwnGraph";

export default function Home() {
  const graph = useOwnGraph();
  if (graph === undefined) return <View />;
  return <HomeScreen graph={graph} />;
}
