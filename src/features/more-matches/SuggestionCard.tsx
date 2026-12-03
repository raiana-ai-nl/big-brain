import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";

import type { Suggestion } from "./useProfileSuggestions";

export type CardState = "open" | "adding" | "added" | "skipped";

type Props = { suggestion: Suggestion; state: CardState; onAdd: () => void; onSkip: () => void };

const KIND = {
  skill: { color: palette.skill, soft: palette.accentSoft, ink: "#0d7a5e", add: "Add skill" },
  interest: { color: palette.interest, soft: palette.interestSoft, ink: palette.interest, add: "Add interest" },
} as const;

const HONEST_SKILL = "A skill says you can do it. Add it only if it's true.";

function Actions({ kind, state, onAdd, onSkip }: { kind: Suggestion["kind"]; state: CardState; onAdd: () => void; onSkip: () => void }) {
  if (state === "added")
    return (
      <View style={[styles.button, styles.done]}>
        <Icon name="check" size={15} color="#0d7a5e" />
        <Text style={styles.doneText}>Added to your graph</Text>
      </View>
    );
  if (state === "skipped") return <Text style={styles.skipped}>Skipped · won’t be suggested again</Text>;
  return (
    <View style={styles.actions}>
      <Pressable style={[styles.button, styles.no]} onPress={onSkip} disabled={state === "adding"} accessibilityRole="button">
        <Text style={styles.noText}>Not for me</Text>
      </Pressable>
      <Pressable style={[styles.button, styles.add, state === "adding" && styles.off]} onPress={onAdd} disabled={state === "adding"} accessibilityRole="button">
        <Text style={styles.addText}>{`+ ${KIND[kind].add}`}</Text>
      </Pressable>
    </View>
  );
}

// One suggestion: what it is, how it connects to the person's graph, why it fits, and Add or Not for me.
export function SuggestionCard({ suggestion, state, onAdd, onSkip }: Props) {
  const kind = KIND[suggestion.kind];
  return (
    <View style={[styles.card, state === "added" && styles.cardAdded, state === "skipped" && styles.cardSkipped]}>
      <View style={styles.top}>
        <View style={styles.name}>
          <View style={[styles.nameDot, { backgroundColor: kind.color }]} />
          <Text style={styles.nameText}>{suggestion.name}</Text>
        </View>
        <Text style={[styles.kind, { color: kind.ink, backgroundColor: kind.soft }]}>{`${suggestion.kind} · ${suggestion.peopleHere} here`}</Text>
      </View>
      {suggestion.bridge && (
        <Text style={styles.bridge}>
          <Text style={styles.bridgeFrom}>{suggestion.bridge.from}</Text>
          {`  →  ${suggestion.bridge.people} ${suggestion.bridge.people === 1 ? "person has" : "people have"} both`}
        </Text>
      )}
      <Text style={styles.why}>{suggestion.why}</Text>
      {suggestion.kind === "skill" && state === "open" && (
        <View style={styles.honest}>
          <Icon name="info" size={14} color={palette.company} />
          <Text style={styles.honestText}>{HONEST_SKILL}</Text>
        </View>
      )}
      <Actions kind={suggestion.kind} state={state} onAdd={onAdd} onSkip={onSkip} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, padding: 14 },
  cardAdded: { borderColor: "rgba(18, 160, 124, 0.45)", backgroundColor: "#f6fcfa" },
  cardSkipped: { opacity: 0.5 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  name: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  nameDot: { width: 9, height: 9, borderRadius: 5 },
  nameText: { fontFamily: fonts.display, fontSize: 16, color: palette.ink, flexShrink: 1 },
  kind: { fontFamily: fonts.mono, fontSize: 10.5, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 8, overflow: "hidden" },
  bridge: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted },
  bridgeFrom: { fontFamily: fonts.bodyMedium, fontSize: 12, color: palette.inkSoft },
  why: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.inkSoft },
  honest: { flexDirection: "row", gap: 6, alignItems: "flex-start" },
  honestText: { flex: 1, fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: palette.muted },
  actions: { flexDirection: "row", gap: 8 },
  button: { height: 38, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  no: { flex: 1, borderWidth: 1, borderColor: palette.line, backgroundColor: "#ffffff" },
  noText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: palette.ink },
  add: { flex: 1.3, backgroundColor: palette.accent },
  addText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: palette.surface },
  off: { opacity: 0.6 },
  done: { backgroundColor: palette.accentSoft },
  doneText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: "#0d7a5e" },
  skipped: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, textAlign: "center", paddingVertical: 4 },
});
