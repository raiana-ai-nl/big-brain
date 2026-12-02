import { useRouter } from "expo-router";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CURRENT_EVENT } from "@/features/home/events";
import { useTabBarSpace } from "@/features/home/TabBar";
import { dayLabel, initials } from "@/features/matches/match-format";
import { PullToMatch, usePullScroll } from "@/features/matches/PullToMatch";
import { Bone, Shimmer } from "@/features/matches/Shimmer";
import { fonts, palette } from "@/features/onboarding/theme";

import { useChatList, type ChatPreview } from "./useChatList";

const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const SKELETON_ROWS = 3;
const PREVIEW_WIDTHS = ["70%", "55%", "62%"] as const;

function when(iso: string): string {
  const day = dayLabel(iso);
  return day === "today" ? TIME.format(new Date(iso)) : day;
}

function preview({ last }: ChatPreview): string {
  if (!last) return "Say hello and pick a place to meet.";
  return last.mine ? `You: ${last.text}` : last.text;
}

function ChatRow({ chat }: { chat: ChatPreview }) {
  const router = useRouter();
  const name = chat.match.person?.name ?? "Your match";
  const fresh = chat.last === null;
  return (
    <Pressable
      style={styles.row}
      onPress={() => router.push({ pathname: "/chat/[id]", params: { id: chat.match.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${name}`}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(name)}</Text>
      </View>
      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={styles.time}>{when(chat.at)}</Text>
        </View>
        <Text style={[styles.preview, fresh && styles.previewFresh]} numberOfLines={1}>{preview(chat)}</Text>
      </View>
    </Pressable>
  );
}

function ChatsSkeleton() {
  return (
    <View style={styles.list} accessibilityRole="progressbar" accessibilityLabel="Loading chats">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <Shimmer key={i} style={styles.row}>
          <Bone width={44} height={44} radius={22} />
          <View style={styles.rowText}>
            <Bone width={120} height={12} />
            <Bone width={PREVIEW_WIDTHS[i]} height={10} />
          </View>
        </Shimmer>
      ))}
    </View>
  );
}

function Note({ children }: { children: string }) {
  return <Text style={styles.note}>{children}</Text>;
}

// The Chats tab: one chat per match you both said yes to, with the last message, most recent first.
export function ChatsScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const { chats, loading, failed, refreshing, refresh } = useChatList();
  const { scrollY, onScroll } = usePullScroll();
  const offline = failed && chats.length === 0;

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        style={styles.screen}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="transparent" />}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: bottomSpace }}
      >
        <View style={styles.pad}>
          <Text style={styles.title}>Chats</Text>
          <Text style={styles.sum}>{`most recent first · ${CURRENT_EVENT.name}`}</Text>
        </View>

        {loading && <ChatsSkeleton />}
        {!loading && offline && <Note>Join the event Wi‑Fi to see your chats.</Note>}
        {!loading && !offline && chats.length === 0 && <Note>No chats yet. When you and a match both press Meet, you can chat here to pick a place to meet.</Note>}
        {!loading && chats.length > 0 && (
          <View style={styles.list}>
            {chats.map((chat) => (
              <ChatRow key={chat.match.id} chat={chat} />
            ))}
          </View>
        )}
      </Animated.ScrollView>
      <PullToMatch scrollY={scrollY} refreshing={refreshing} top={insets.top} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  pad: { paddingHorizontal: 22 },
  title: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: -1, color: palette.ink, marginTop: 8 },
  sum: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted, marginTop: 6 },
  list: { marginTop: 14, marginHorizontal: 22 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.inkSoft, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  rowText: { flex: 1, gap: 4 },
  rowTop: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  name: { flex: 1, fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.ink },
  time: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  preview: { fontFamily: fonts.body, fontSize: 13.5, color: palette.muted },
  previewFresh: { color: palette.accent },
  note: { marginTop: 18, marginHorizontal: 22, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 16, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
});
