import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useChatStarted } from "@/features/chats/useChatStarted";
import { Icon } from "@/features/home/icons";
import type { Match } from "@/features/home/useMatches";
import { useOwnGraph } from "@/features/home/useOwnGraph";
import { AnonAvatar } from "@/features/matches/AnonAvatar";
import { DecisionButtons } from "@/features/matches/DecisionButtons";
import { MeetScreen } from "@/features/met/MeetScreen";
import { MatchDetailSkeleton } from "@/features/matches/MatchSkeletons";
import { fitText, hasFit, sharedCount, whenAndWhere } from "@/features/matches/match-format";
import { ReasonGroups } from "@/features/matches/ReasonGroups";
import { SharedGraph } from "@/features/matches/SharedGraph";
import { useMatch } from "@/features/matches/useMatch";
import { fonts, palette } from "@/features/onboarding/theme";

const MATCHES_ROUTE = "/matches";

const firstNameOf = (match: Match) => match.person?.name?.trim().split(/\s+/)[0] ?? "them";

function outcome(match: Match, chatStarted: boolean): string | null {
  const next = chatStarted ? "Your chat is open, so agree there where to meet." : "Start a chat to pick a place to meet.";
  if (match.status === "ACCEPTED") return `It's a match. ${match.person?.name ?? "They"} said yes too. ${next}`;
  if (match.myDecision === "ACCEPTED") return "You said yes. If they say yes too, you'll get a notification and see who they are.";
  if (match.myDecision === "DECLINED") return "You passed on this match.";
  return null;
}

function Header({ match }: { match: Match }) {
  const revealed = match.status === "ACCEPTED" && match.person;
  return (
    <View style={styles.head}>
      <View style={styles.headText}>
        {revealed ? (
          <>
            <Text style={styles.name}>{match.person?.name ?? "Your match"}</Text>
            {match.person?.headline ? <Text style={styles.headline}>{match.person.headline}</Text> : null}
          </>
        ) : (
          <Text style={[styles.bigFit, !hasFit(match) && styles.bigFitUnknown]}>
            {fitText(match)}
            {hasFit(match) && <Text style={styles.bigPct}>%</Text>}
          </Text>
        )}
        <Text style={styles.sub}>{`${revealed && hasFit(match) ? `${fitText(match)}% fit · ` : hasFit(match) ? "fit · " : ""}${sharedCount(match)} ${sharedCount(match) === 1 ? "thing" : "things"} in common`}</Text>
      </View>
      <AnonAvatar id={match.id} />
    </View>
  );
}

// One match in detail: the fit, your graph and theirs joined by what you share, and Pass or Meet. Opened from a card or a push.
export default function MatchDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const mine = useOwnGraph();
  const { match, error, deciding, decide } = useMatch(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace(MATCHES_ROUTE));
  const pending = match?.myDecision === "PENDING";
  const accepted = match?.status === "ACCEPTED";
  const openChat = () => router.push({ pathname: "/chat/[id]", params: { id } });
  const chatStarted = useChatStarted(id, accepted);
  const result = match ? outcome(match, chatStarted) : null;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + (pending || accepted ? 100 : 32) }}>
        <View style={styles.topRow}>
          <Pressable onPress={back} style={styles.back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back to matches">
            <View style={styles.flip}>
              <Icon name="chevron" size={16} />
            </View>
            <Text style={styles.backText}>Matches</Text>
          </Pressable>
          {match && <Text style={styles.when}>{whenAndWhere(match)}</Text>}
        </View>

        {!match && !error && <MatchDetailSkeleton />}
        {error && <Text style={styles.error}>{error}</Text>}

        {match && (
          <View style={styles.body}>
            <Header match={match} />
            {mine && <SharedGraph match={match} mine={mine} />}
            <ReasonGroups match={match} detailed />
            {result ? (
              <Text style={styles.result}>{result}</Text>
            ) : (
              <Text style={styles.why}>
                Their name and the rest of their graph stay hidden until you <Text style={styles.whyBold}>both press Meet</Text>.
              </Text>
            )}
            {match.status === "ACCEPTED" &&
              (match.met ? (
                <Text style={styles.result}>You two met in person, and swapped your graphs.</Text>
              ) : (
                <View style={styles.meet}>
                  <Text style={styles.meetTitle}>Together now?</Text>
                  <Text style={styles.meetBody}>{`Let ${firstNameOf(match)} scan your code, or scan theirs. Your phones swap your graphs directly.`}</Text>
                  <MeetScreen compact />
                </View>
              ))}
          </View>
        )}
      </ScrollView>
      {match && pending && (
        <View style={[styles.actions, { paddingBottom: insets.bottom + 12 }]}>
          <DecisionButtons onDecide={decide} disabled={deciding} tall />
        </View>
      )}
      {match && accepted && (
        <View style={[styles.actions, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable style={styles.chat} onPress={openChat} accessibilityRole="button">
            <Icon name="chat" size={18} color={palette.surface} />
            <Text style={styles.chatText}>{chatStarted ? "Go to chat" : "Start chatting"}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 22, height: 36 },
  back: { flexDirection: "row", alignItems: "center", gap: 4 },
  flip: { transform: [{ scaleX: -1 }] },
  backText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  when: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted },
  error: { margin: 22, fontFamily: fonts.body, fontSize: 14, color: palette.school },
  body: { paddingHorizontal: 22, gap: 16, marginTop: 10 },
  head: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  headText: { flex: 1 },
  bigFit: { fontFamily: fonts.display, fontSize: 54, lineHeight: 56, letterSpacing: -2, color: palette.ink },
  bigFitUnknown: { color: palette.line },
  bigPct: { fontSize: 26 },
  name: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: palette.ink },
  headline: { fontFamily: fonts.body, fontSize: 14, color: palette.muted, marginTop: 2 },
  sub: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted, marginTop: 6 },
  why: { backgroundColor: "#f1f3f7", borderRadius: 16, padding: 14, fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: palette.inkSoft },
  whyBold: { fontFamily: fonts.bodySemibold, color: palette.ink },
  result: { backgroundColor: palette.accentSoft, borderRadius: 16, padding: 14, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: palette.ink },
  chat: { height: 50, borderRadius: 14, backgroundColor: palette.person, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  chatText: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  meet: { gap: 10, borderWidth: 1, borderColor: palette.line, borderRadius: 16, padding: 14 },
  meetTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  meetBody: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: palette.muted },
  actions: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 12, backgroundColor: "rgba(251, 251, 253, 0.94)", borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
});
