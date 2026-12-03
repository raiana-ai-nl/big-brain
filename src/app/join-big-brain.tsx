import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useOwnGraph } from "@/features/home/useOwnGraph";
import { JoinFlow } from "@/features/join/JoinFlow";
import { OfflineScreen } from "@/features/join/OfflineScreen";
import { isBigBrainReachable } from "@/lib/big-brain-api";
import { palette } from "@/features/onboarding/theme";
import { useAuthSession } from "@/lib/useAuthSession";

type Step = "checking" | "joining" | "offline";

const CHECK_TIMEOUT_MS = 3000;
const ANON_ID_LENGTH = 6;
const anonIdOf = (uid: string) => `u_${uid.slice(0, ANON_ID_LENGTH).toLowerCase()}`;

// "Join the Big Brain" from an event card, or a sync after changes: checks the event network, then plays the join animation
// or asks for the event Wi-Fi. `event` names the event and `sync` marks a sync of changes, for the title.
export default function Join() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { event, sync } = useLocalSearchParams<{ event?: string; sync?: string }>();
  const title = event ? `${sync ? "Syncing to" : "Joining"} ${event}` : undefined;
  const { user } = useAuthSession();
  const graph = useOwnGraph();
  const [step, setStep] = useState<Step>("checking");

  const check = useCallback(async () => {
    setStep("checking");
    setStep((await isBigBrainReachable(CHECK_TIMEOUT_MS)) ? "joining" : "offline");
  }, []);

  useEffect(() => {
    let active = true;
    isBigBrainReachable(CHECK_TIMEOUT_MS).then((reachable) => active && setStep(reachable ? "joining" : "offline"));
    return () => {
      active = false;
    };
  }, []);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/home"));

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
      <Stack.Screen options={{ headerShown: false, presentation: "fullScreenModal" }} />
      {step === "offline" && <OfflineScreen retrying={false} onRetry={check} onDashboard={close} />}
      {step === "joining" && graph && user && <JoinFlow graph={graph} anonId={anonIdOf(user.uid)} title={title} onClose={close} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24, backgroundColor: palette.surface },
});
