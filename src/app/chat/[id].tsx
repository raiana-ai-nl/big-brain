import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useRef } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { firstMessageTask, useAssistantTask } from "@/features/assistant";
import { ChatHeader } from "@/features/chat/ChatHeader";
import { Composer } from "@/features/chat/Composer";
import { MessageList } from "@/features/chat/MessageList";
import { useOwnGraph } from "@/features/home/useOwnGraph";
import { GrowingGraph } from "@/features/matches/GrowingGraph";
import { initials } from "@/features/matches/match-format";
import { useMatch } from "@/features/matches/useMatch";
import { useMatchChat } from "@/features/matches/useMatchChat";
import { fonts, palette } from "@/features/onboarding/theme";

const MATCHES_ROUTE = "/matches";

function ChatStart({ firstName, eventName }: { firstName: string; eventName?: string }) {
  return (
    <View style={styles.start}>
      <Text style={styles.startKicker}>{eventName ? `it's a match · ${eventName}` : "it's a match"}</Text>
      <Text style={styles.startText}>{`You and ${firstName} both said yes. Say hello and pick a place to meet.`}</Text>
    </View>
  );
}

// A one-to-one chat with someone you both said yes to, to agree where to meet at the event.
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scroll = useRef<ScrollViewInstance>(null);
  const mine = useOwnGraph();
  const { match, error } = useMatch(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace(MATCHES_ROUTE));
  const openMatch = () => (router.canGoBack() ? router.back() : router.push({ pathname: "/match/[id]", params: { id } }));
  const name = match?.person?.name ?? "your match";
  const firstName = name.split(/\s+/)[0];
  const accepted = match?.status === "ACCEPTED";
  const { messages, sending, error: chatError, send } = useMatchChat(id, accepted);
  const firstMessage = useAssistantTask(firstMessageTask);
  const chatEmpty = accepted && messages.length === 0;

  if (!match) {
    return (
      <View style={[styles.screen, styles.centre]}>
        <Stack.Screen options={{ headerShown: false }} />
        {error ? <Text style={styles.note}>{error}</Text> : <GrowingGraph size={64} />}
      </View>
    );
  }

  const suggestFirstMessage = async () => {
    const shared = [...match.sharedSkills, ...match.sharedInterests, ...match.sharedLanguages];
    const answer = await firstMessage.run({ name: match.person?.name ?? null, headline: match.person?.headline ?? null, shared, eventName: match.event?.name ?? null });
    return answer?.message ?? null;
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ChatHeader match={match} mine={mine} top={insets.top} onBack={back} onInfo={openMatch} />
        <ScrollView
          ref={scroll}
          style={styles.screen}
          contentContainerStyle={styles.messages}
          keyboardDismissMode="interactive"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
        >
          {accepted ? <ChatStart firstName={firstName} eventName={match.event?.name} /> : <Text style={styles.note}>You can chat once you both said yes.</Text>}
          <MessageList messages={messages} myInitials={initials(mine?.nodes[0]?.title ?? "You")} theirInitials={initials(name)} />
          {chatError && <Text style={styles.error}>{chatError}</Text>}
          {firstMessage.error && <Text style={styles.error}>{firstMessage.error}</Text>}
          {__DEV__ && chatEmpty && firstMessage.notReadyReason && <Text style={styles.devNote}>{`On-device model: ${firstMessage.notReadyReason}`}</Text>}
        </ScrollView>
        {accepted && (
          <Composer
            placeholder={`Message ${firstName}`}
            bottom={insets.bottom}
            sending={sending}
            onSend={send}
            suggestion={chatEmpty && firstMessage.ready ? { label: "Suggest a first message", running: firstMessage.running, onSuggest: suggestFirstMessage } : undefined}
          />
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  centre: { alignItems: "center", justifyContent: "center" },
  messages: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 16, flexGrow: 1 },
  start: { alignItems: "center", gap: 4, paddingVertical: 6, paddingHorizontal: 24 },
  startKicker: { fontFamily: fonts.mono, fontSize: 11, color: palette.accent },
  startText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: palette.muted, textAlign: "center" },
  error: { marginTop: 12, fontFamily: fonts.body, fontSize: 13, color: palette.school, textAlign: "center" },
  devNote: { marginTop: 12, fontFamily: fonts.mono, fontSize: 11, color: "#8a5512", textAlign: "center" },
  note: { margin: 22, fontFamily: fonts.body, fontSize: 14, color: palette.muted, textAlign: "center" },
});
