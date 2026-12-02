import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

import type { Notice } from "./profile-changes";

const SHOW_MS = 4500;

// A short message at the top of the screen after a change, gone after a few seconds.
export function Toast({ notice, onHide }: { notice: Notice | null; onHide: () => void }) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onHide, SHOW_MS);
    return () => clearTimeout(timer);
  }, [notice, onHide]);

  if (!notice) return null;
  const done = notice.tone === "done";
  return (
    <Animated.View entering={FadeInUp} exiting={FadeOutUp} style={[styles.toast, { top: insets.top + 6 }]} accessibilityRole="alert">
      <View style={[styles.icon, { backgroundColor: done ? palette.accent : palette.school }]}>
        <Icon name={done ? "check" : "close"} size={18} color={palette.surface} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{notice.title}</Text>
        <Text style={styles.body}>{notice.body}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    left: 14,
    right: 14,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: palette.ink,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: palette.ink,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
  },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  body: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: "rgba(251, 251, 253, 0.8)" },
});
