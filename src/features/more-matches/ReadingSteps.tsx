import { StyleSheet, Text, View } from "react-native";

import { Icon } from "@/features/home/icons";
import { fonts, palette } from "@/features/onboarding/theme";
import type { MyProfile } from "@/linkedin/my-profile";

import { ReadingRoomArt } from "./ReadingRoomArt";
import { RingSpinner } from "./RingSpinner";
import type { EventSize, SuggestionPhase } from "./useProfileSuggestions";

type Props = { phase: SuggestionPhase; profile: MyProfile | null; eventSize: EventSize | null; eventName: string | null };

type Step = { phase: SuggestionPhase; title: string; detail: string };

const ORDER: SuggestionPhase[] = ["graph", "event", "picking"];
const THE_EVENT = "the event";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

function graphDetail(profile: MyProfile | null): string {
  if (!profile) return "Your skills, interests and work, on this phone";
  return `${count(profile.skills.length, "skill")}, ${count(profile.interests.length, "interest")}, ${count(profile.roles.length, "job")} · on this phone`;
}

function eventDetail(size: EventSize | null): string {
  if (!size) return "Skills and interests people here have · counts only, no names";
  const from = size.people === null ? "" : ` from ${size.people} people`;
  return `${size.topics} topics and skills${from} · counts only, no names`;
}

function StepDot({ state }: { state: "done" | "now" | "later" }) {
  if (state === "done")
    return (
      <View style={[styles.dot, styles.dotDone]}>
        <Icon name="check" size={13} color={palette.surface} />
      </View>
    );
  if (state === "now") return <RingSpinner />;
  return <View style={[styles.dot, styles.dotLater]} />;
}

// The honest progress of a run: your graph next to the event's topics, and three real steps, each done when it is.
export function ReadingSteps({ phase, profile, eventSize, eventName }: Props) {
  const current = ORDER.indexOf(phase);
  const steps: Step[] = [
    { phase: "graph", title: "Read your graph", detail: graphDetail(profile) },
    { phase: "event", title: "Looked at the event", detail: eventDetail(eventSize) },
    { phase: "picking", title: "Picking what fits you", detail: "Close to what you have, and popular here" },
  ];
  const eventLabel = eventSize ? `${eventName ?? THE_EVENT} · ${eventSize.topics} topics` : (eventName ?? THE_EVENT);

  return (
    <View>
      <ReadingRoomArt initial={(profile?.name ?? "You").charAt(0).toUpperCase()} eventLabel={eventLabel} />
      {steps.map((step, index) => (
        <View key={step.phase} style={[styles.step, index < steps.length - 1 && styles.stepLine]}>
          <StepDot state={index < current ? "done" : index === current ? "now" : "later"} />
          <View style={styles.stepText}>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepDetail}>{step.detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 12, paddingVertical: 11 },
  stepLine: { borderBottomWidth: 1, borderBottomColor: palette.line },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 1 },
  dotDone: { backgroundColor: palette.accent },
  dotLater: { borderWidth: 2, borderColor: palette.line },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.ink },
  stepDetail: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: palette.muted, marginTop: 2 },
});
