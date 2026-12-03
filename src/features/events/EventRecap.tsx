import { useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";

import { eventRecapTask, hasEventToRecap, readEventFacts, recapProblem, SuggestButton, useAssistantTask, withHashtags, withMentions, type RecapMatch, type RecapTable } from "@/features/assistant";
import { useMatches } from "@/features/home/useMatches";
import { similar } from "@/features/matches/match-format";
import { useMeetupDecisions, decisionOf } from "@/features/meetups/meetup-decisions";
import { isExampleMeetup } from "@/features/meetups/meetup-examples";
import { tableName } from "@/features/meetups/meetup-format";
import { useMeetups } from "@/features/home/useMeetups";
import { fonts, palette } from "@/features/onboarding/theme";

const NOTHING_YET = "Nothing to write about yet. Accept a match, join a table, or record a meeting, and try again.";
const COULD_NOT_READ = "Couldn't read your graph on this phone. Try again.";
const WRONG_NAME = "The phone mixed up a company with a person, twice. Try again.";
const ATTEMPTS = 2;

// On an event's page: the phone's own model writes a LinkedIn post about who you met and what you learned there, from
// the graph and meetings stored here and the matches and tables the app already shows. Nothing is sent anywhere;
// you copy the text and post it yourself.
export function EventRecap({ eventName }: { eventName: string }) {
  const recap = useAssistantTask(eventRecapTask);
  const [post, setPost] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [mentioned, setMentioned] = useState<string[]>([]);
  // What the app already loaded for its own screens: the people you both said yes to, and the tables you are going to.
  const { accepted } = useMatches();
  const meetups = useMeetups();
  const decisions = useMeetupDecisions();
  const matches: RecapMatch[] = accepted.map((match) => ({
    name: match.person?.name ?? null,
    shared: [...match.sharedSkills, ...match.sharedInterests, ...similar(match)],
    why: match.description ?? null,
  }));
  const tables: RecapTable[] = meetups
    .filter((meetup) => !isExampleMeetup(meetup) && decisionOf(meetup, decisions) === "GOING")
    .map((meetup) => ({ name: tableName(meetup), about: meetup.description ?? null }));

  const write = async () => {
    setNote(null);
    let facts;
    try {
      facts = await readEventFacts();
    } catch {
      setNote(COULD_NOT_READ);
      return;
    }
    const input = { ...facts, matches, tables };
    if (!hasEventToRecap(input)) {
      setNote(NOTHING_YET);
      return;
    }
    const full = { ...input, eventName };
    // A post that takes a company or the event for a person ("I talked to Raiana") is never shown: one more try, then a note.
    let answer = null;
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      answer = await recap.run(full);
      if (!answer || !recapProblem(answer.post, full)) break;
      answer = null;
      if (attempt === ATTEMPTS - 1) setNote(WRONG_NAME);
    }
    if (!answer) return;
    // People become "@Full Name", and the hashtags are chosen by code from this event's own subjects.
    const tagged = withMentions(answer.post, full);
    setMentioned(tagged.mentioned);
    setPost(withHashtags(tagged.post, full));
  };

  // The share sheet has Copy, and LinkedIn when it is installed. The person chooses; the app posts nothing.
  const share = () => void Share.share({ message: post ?? "" }).catch(() => undefined);

  return (
    <View style={styles.box}>
      <Text style={styles.lead}>A LinkedIn post about who you met and what you learned here, written on this phone from your matches, your tables and your meetings.</Text>
      {recap.ready ? (
        <SuggestButton label={post ? "Write another version" : "Write my LinkedIn post"} running={recap.running} onPress={write} />
      ) : (
        <Text style={styles.note}>{recap.notReadyReason ?? "Checking if this phone can write it…"}</Text>
      )}
      {(note ?? recap.error) && <Text style={styles.note}>{note ?? recap.error}</Text>}
      {post && (
        <>
          <Text style={styles.post} selectable>
            {post}
          </Text>
          <Pressable onPress={share} style={styles.copy} accessibilityRole="button" accessibilityLabel="Copy or share the post">
            <Text style={styles.copyText}>Copy or share</Text>
          </Pressable>
          {mentioned.length > 0 && (
            <Text style={styles.hint}>
              {`To tag ${mentioned.join(", ")}: LinkedIn only tags someone you pick from its list. After pasting, tap at the end of each @name, delete the last letter, type it again and choose the person.`}
            </Text>
          )}
          <Text style={styles.hint}>Read it before you post: the phone wrote it from what it has, and it can be wrong.</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, borderRadius: 20, padding: 14, gap: 10 },
  lead: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: palette.muted },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.muted },
  post: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 21, color: palette.ink, backgroundColor: "#f1f3f7", borderRadius: 14, padding: 12, overflow: "hidden" },
  copy: { alignSelf: "flex-start", backgroundColor: palette.ink, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 16 },
  copyText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  hint: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: palette.muted },
});
