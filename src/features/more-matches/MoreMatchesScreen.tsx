import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/features/home/icons";
import { useEvents } from "@/features/home/useEvents";
import { useBigBrainStatus } from "@/features/join/useBigBrainStatus";
import { fonts, palette } from "@/features/onboarding/theme";
import { SyncBanner } from "@/features/profile/SyncBanner";

import { ReadingSteps } from "./ReadingSteps";
import { SuggestionCard, type CardState } from "./SuggestionCard";
import { useProfileSuggestions, type Suggestion } from "./useProfileSuggestions";

const READING = new Set(["graph", "event", "picking"]);

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function Header({ kicker, title, lead, onClose }: { kicker: string; title: string; lead: string; onClose: () => void }) {
  return (
    <View>
      <View style={styles.headRow}>
        <View style={styles.headText}>
          <Text style={styles.kicker}>{kicker}</Text>
          <Text style={styles.title}>{title}</Text>
        </View>
        <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
          <Icon name="close" size={14} />
        </Pressable>
      </View>
      <Text style={styles.lead}>{lead}</Text>
    </View>
  );
}

function Button({ label, onPress, tone = "accent" }: { label: string; onPress: () => void; tone?: "accent" | "ghost" }) {
  return (
    <Pressable style={[styles.button, tone === "ghost" ? styles.ghost : styles.accent]} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.buttonText, tone === "ghost" && styles.ghostText]}>{label}</Text>
    </Pressable>
  );
}

function AddedChips({ added }: { added: Suggestion[] }) {
  return (
    <View style={styles.chips}>
      {added.map((suggestion) => (
        <View key={suggestion.name} style={styles.chip}>
          <View style={[styles.chipDot, { backgroundColor: suggestion.kind === "skill" ? palette.skill : palette.interest }]} />
          <Text style={styles.chipText}>{suggestion.name}</Text>
        </View>
      ))}
    </View>
  );
}

// "Get more matches": the assistant reads the person's graph and what people at the event have, suggests up to three
// skills or interests, and saves the ones the person adds on the phone, ready to sync.
export function MoreMatchesScreen({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { phase, profile, eventSize, suggestions, fetchedAt, byAssistant, add, dismiss } = useProfileSuggestions();
  const events = useEvents(useBigBrainStatus().status);
  const eventName = (events.find((event) => event.live) ?? events[0])?.name ?? null;
  const [cards, setCards] = useState<Record<string, CardState>>({});
  const [finished, setFinished] = useState(false);
  const stateOf = (suggestion: Suggestion): CardState => cards[suggestion.name] ?? "open";
  const setCard = (suggestion: Suggestion, state: CardState) => setCards((current) => ({ ...current, [suggestion.name]: state }));
  const added = suggestions.filter((suggestion) => stateOf(suggestion) === "added");

  const onAdd = async (suggestion: Suggestion) => {
    setCard(suggestion, "adding");
    try {
      await add(suggestion);
      setCard(suggestion, "added");
    } catch {
      setCard(suggestion, "open");
    }
  };
  const onSkip = (suggestion: Suggestion) => {
    dismiss(suggestion);
    setCard(suggestion, "skipped");
  };
  const onDone = () => (added.length > 0 ? setFinished(true) : onClose());

  let body;
  if (READING.has(phase)) {
    body = (
      <>
        <Header kicker="your assistant" title="Reading the room" lead={`Comparing your graph with what people at ${eventName ?? "the event"} have and talk about.`} onClose={onClose} />
        <ReadingSteps phase={phase} profile={profile} eventSize={eventSize} eventName={eventName} />
      </>
    );
  } else if (phase === "offline") {
    body = (
      <>
        <Header kicker="your assistant" title="Can’t reach Braive" lead="Join the event Wi‑Fi so your assistant can see what people here have, then try again." onClose={onClose} />
        <Button label="Close" tone="ghost" onPress={onClose} />
      </>
    );
  } else if (phase === "no-graph") {
    body = (
      <>
        <Header kicker="your assistant" title="Build your graph first" lead="Your assistant suggests from your own graph. Add your LinkedIn PDF on Me, then come back." onClose={onClose} />
        <Button label="Close" tone="ghost" onPress={onClose} />
      </>
    );
  } else if (finished) {
    body = (
      <>
        <Header kicker="saved on your phone" title="Your graph grew" lead="Braive sees it when you sync, and your matches use it after that." onClose={onClose} />
        <Text style={styles.label}>added</Text>
        <AddedChips added={added} />
        <View style={styles.sync}>
          <SyncBanner />
        </View>
        <Button label="Later" tone="ghost" onPress={onClose} />
      </>
    );
  } else if (suggestions.length === 0) {
    body = (
      <>
        <Header kicker="your assistant" title="Nothing new to suggest" lead="You already have what people here talk about most. Check back later as more people join." onClose={onClose} />
        <Button label="Close" tone="ghost" onPress={onClose} />
      </>
    );
  } else {
    body = (
      <>
        <Header
          kicker={`${suggestions.length} ${suggestions.length === 1 ? "suggestion" : "suggestions"}`}
          title="Add to your graph?"
          lead="Only add what’s true for you. Nothing changes until you tap Add."
          onClose={onClose}
        />
        <View style={styles.cards}>
          {suggestions.map((suggestion) => (
            <SuggestionCard key={suggestion.name} suggestion={suggestion} state={stateOf(suggestion)} onAdd={() => onAdd(suggestion)} onSkip={() => onSkip(suggestion)} />
          ))}
        </View>
        <Text style={styles.source}>
          {[byAssistant ? "Picked by the assistant on your phone" : "From the counts at the event", fetchedAt ? `topics from ${clock(fetchedAt)}` : null].filter(Boolean).join(" · ")}
        </Text>
        <Button label="Done" onPress={onDone} />
      </>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      {body}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  content: { paddingHorizontal: 22, paddingTop: 22, gap: 4 },
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  headText: { flex: 1 },
  kicker: { fontFamily: fonts.mono, fontSize: 12, color: palette.accent },
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 30, letterSpacing: -0.5, color: palette.ink, marginTop: 6 },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#f1f3f7", alignItems: "center", justifyContent: "center" },
  lead: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted, marginTop: 6 },
  cards: { gap: 10, marginTop: 16 },
  source: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, textAlign: "center", marginTop: 14 },
  label: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, marginTop: 20, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#f1f3f7", borderRadius: 999, paddingVertical: 5, paddingLeft: 9, paddingRight: 11 },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: palette.inkSoft },
  sync: { marginTop: 18 },
  button: { height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 14 },
  accent: { backgroundColor: palette.accent },
  ghost: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line },
  buttonText: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  ghostText: { color: palette.ink },
});
