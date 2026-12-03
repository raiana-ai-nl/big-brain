import type { TabTriggerSlotProps } from "expo-router/ui";
import { BlurView } from "expo-blur";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, palette } from "@/features/onboarding/theme";

import { Icon, type IconName } from "./icons";

export const TABS: { name: string; href: "/home" | "/events" | "/matches" | "/connections" | "/chats" | "/meetings" | "/me"; label: string; icon: IconName }[] = [
  { name: "home", href: "/home", label: "Home", icon: "home" },
  { name: "events", href: "/events", label: "Events", icon: "events" },
  { name: "matches", href: "/matches", label: "Matches", icon: "matches" },
  { name: "connections", href: "/connections", label: "Connections", icon: "connections" },
  { name: "chats", href: "/chats", label: "Chats", icon: "chat" },
  { name: "meetings", href: "/meetings", label: "Meetings", icon: "meetings" },
  { name: "me", href: "/me", label: "Me", icon: "me" },
];

export const TAB_BAR_HEIGHT = 56;
// With seven tabs a long label ("Connections") shrinks to fit its slot instead of being cut.
const LABEL_MIN_SCALE = 0.7;
const BAR_GAP = 8;
const BLUR = 40;

type TabButtonProps = Omit<TabTriggerSlotProps, "ref" | "href"> & { label: string; icon: IconName; badge?: boolean };

export function TabButton({ isFocused, label, icon, badge = false, onPress, onLongPress }: TabButtonProps) {
  const color = isFocused ? palette.person : palette.ink;
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} style={[styles.tab, isFocused && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: isFocused }}>
      <View>
        <Icon name={icon} size={20} color={color} />
        {badge && <View style={styles.badge} accessibilityLabel="Changes to sync" />}
      </View>
      <Text style={[styles.label, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={LABEL_MIN_SCALE}>
        {label}
      </Text>
    </Pressable>
  );
}

// Space the screens leave at the bottom so their content can scroll clear of the floating bar.
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + BAR_GAP + TAB_BAR_HEIGHT + 16;
}

// The floating frosted capsule. Its children are the tab triggers; the active one sits on a white pill in the person blue.
export function TabBar(props: ComponentProps<typeof View>) {
  const insets = useSafeAreaInsets();
  return (
    <View {...props} style={[styles.shadow, { bottom: insets.bottom + BAR_GAP }]}>
      <View style={styles.glass}>
        <BlurView intensity={BLUR} tint="light" style={StyleSheet.absoluteFill} />
        <View style={styles.frost} pointerEvents="none" />
        <View style={styles.row}>{props.children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: "absolute",
    left: 14,
    right: 14,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    backgroundColor: "rgba(251, 251, 253, 0.6)",
    shadowColor: palette.ink,
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  glass: {
    flex: 1,
    borderRadius: TAB_BAR_HEIGHT / 2,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: palette.line,
  },
  frost: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(251, 251, 253, 0.45)", borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.95)", borderRadius: TAB_BAR_HEIGHT / 2 },
  row: { flex: 1, flexDirection: "row", padding: 4 },
  tab: { flex: 1, borderRadius: 24, alignItems: "center", justifyContent: "center", gap: 1, paddingHorizontal: 2 },
  tabOn: {
    backgroundColor: "#ffffff",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  label: { fontFamily: fonts.bodySemibold, fontSize: 10 },
  badge: { position: "absolute", top: -2, right: -4, width: 9, height: 9, borderRadius: 5, backgroundColor: palette.alert, borderWidth: 1.5, borderColor: "#ffffff" },
});
