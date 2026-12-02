import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { loadDashboardGraph, type DashboardGraph } from "@/features/dashboard/load-graph";

// The graph saved on this phone: undefined while loading, null when there is none yet. Reloads when the screen comes back into view.
export function useOwnGraph(): DashboardGraph | null | undefined {
  const [graph, setGraph] = useState<DashboardGraph | null | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadDashboardGraph()
        .then((loaded) => active && setGraph(loaded))
        .catch(() => active && setGraph(null));
      return () => {
        active = false;
      };
    }, []),
  );
  return graph;
}
