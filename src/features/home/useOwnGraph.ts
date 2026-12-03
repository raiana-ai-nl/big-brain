import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { loadDashboardGraph, type DashboardGraph } from "@/features/dashboard/load-graph";
import { useAuthSession } from "@/lib/useAuthSession";

type Loaded = { uid: string; graph: DashboardGraph | null };

// The signed-in account's graph saved on this phone: undefined while loading, null when there is none yet. Reloads when the screen comes back into view.
export function useOwnGraph(): DashboardGraph | null | undefined {
  const { user } = useAuthSession();
  const uid = user?.uid;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      let active = true;
      loadDashboardGraph()
        .then((graph) => active && setLoaded({ uid, graph }))
        .catch(() => active && setLoaded({ uid, graph: null }));
      return () => {
        active = false;
      };
    }, [uid]),
  );
  return uid && loaded?.uid === uid ? loaded.graph : undefined;
}
