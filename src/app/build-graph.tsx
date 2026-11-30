import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { BuildGraphFlow } from "@/features/build-graph/BuildGraphFlow";

export default function BuildGraph() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      <BuildGraphFlow />
    </>
  );
}
