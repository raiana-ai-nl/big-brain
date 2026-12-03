import { Redirect, Stack, useRouter } from "expo-router";
import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { deviceId } from "@/features/braive/device";
import { useSkippedGraph } from "@/features/build-graph/graph-skip";
import { usePendingSync } from "@/features/braive/pending-sync";
import { watchMatchPushes } from "@/features/braive/push";
import { TabBar, TabButton, TABS } from "@/features/home/TabBar";
import { useOwnGraph } from "@/features/home/useOwnGraph";
import { palette } from "@/features/onboarding/theme";
import { useOnboardingFonts } from "@/features/onboarding/useOnboardingFonts";
import { useAuthSession } from "@/lib/useAuthSession";

const LOGIN_ROUTE = "/login";
const BUILD_GRAPH_ROUTE = "/build-graph";

const SYNC_BADGE_TAB = "me";
const PUSH_ROUTES = { match: "/match/[id]", chat: "/chat/[id]", meetup: "/meetup/[id]" } as const;

// While signed in, tell Big Brain about every match and meetup push this phone receives; tapping one opens the match, its chat or the meetup.
function useMatchPushes(uid: string | undefined) {
  const router = useRouter();
  useEffect(() => {
    if (!uid) return;
    let stop: (() => void) | undefined;
    let active = true;
    deviceId()
      .then((id) => {
        if (active) stop = watchMatchPushes(id, (target) => router.push({ pathname: PUSH_ROUTES[target.kind], params: { id: target.id } }));
      })
      .catch(() => {});
    return () => {
      active = false;
      stop?.();
    };
  }, [uid, router]);
}

// The signed-in app: five tabs under one floating frosted menu. Without a session it goes to login, without a graph to the onboarding.
export default function TabsLayout() {
  const fontsLoaded = useOnboardingFonts();
  const { user, isLoading } = useAuthSession();
  const graph = useOwnGraph();
  useMatchPushes(user?.uid);
  const syncPending = usePendingSync() !== null;
  const skippedGraph = useSkippedGraph(user?.uid);

  if (!isLoading && !user) return <Redirect href={LOGIN_ROUTE} />;
  if (graph === null && !skippedGraph) return <Redirect href={BUILD_GRAPH_ROUTE} />;
  if (isLoading || !fontsLoaded || graph === undefined) return <View style={styles.screen} />;

  return (
    <Tabs style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <TabSlot />
      <TabList asChild>
        <TabBar>
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton label={tab.label} icon={tab.icon} badge={tab.name === SYNC_BADGE_TAB && syncPending} />
            </TabTrigger>
          ))}
        </TabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
});
