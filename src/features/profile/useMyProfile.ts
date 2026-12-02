import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { loadDashboardGraph, type DashboardGraph } from "@/features/dashboard/load-graph";
import { loadMyProfile, type MyProfile } from "@/linkedin/my-profile";

type MyProfileState = { profile: MyProfile | null | undefined; graph: DashboardGraph | null; reload: () => Promise<void> };

// The Me tab's data from the phone's graph: the profile (undefined while loading) and the graph to draw.
// Reloads when the tab comes back into view, and after every change through `reload`.
export function useMyProfile(): MyProfileState {
  const [profile, setProfile] = useState<MyProfile | null | undefined>(undefined);
  const [graph, setGraph] = useState<DashboardGraph | null>(null);

  const reload = useCallback(async () => {
    const loaded = await loadMyProfile();
    const drawn = await loadDashboardGraph();
    setProfile(loaded);
    setGraph(drawn);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload().catch(() => setProfile(null));
    }, [reload]),
  );

  return { profile, graph, reload };
}
