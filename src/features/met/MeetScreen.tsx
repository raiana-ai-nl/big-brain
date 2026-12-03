import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { fonts, palette } from "@/features/onboarding/theme";

import { CodeScanner } from "./CodeScanner";
import type { Met } from "./exchange";
import { codeLink, readCode, spaced } from "./meet-code";
import { useMeetExchange, type MeetState } from "./useMeetExchange";

const QR_SIZE = 200;
const COMPACT_QR_SIZE = 168;

const PROGRESS: Partial<Record<MeetState["phase"], string>> = {
  connecting: "Found the other phone. Connecting…",
  exchanging: "Swapping your graphs…",
};

function doneText(met: Met): string {
  const who = met.name ?? "this person";
  if (!met.told) return `${who}'s graph is on this phone. Braive could not be reached; it will hear that you met on your next sync.`;
  if (met.matchId && !met.bothConfirmed) return `${who}'s graph is on this phone. Braive marks you as met once their phone confirms too.`;
  return `${who}'s graph is on this phone, and Braive knows you met.`;
}

// "My code": this person's QR code for someone they meet, and a scanner for the other person's code.
// When one scans the other's code, the two phones swap their graphs directly and tell Big Brain they met.
// `scannedCode`: a code that opened the app from the phone's own camera.
// `compact`: a smaller code without the long explanation, for showing it inside another page.
export function MeetScreen({ scannedCode, compact = false }: { scannedCode?: string; compact?: boolean }) {
  const { phase, myCode, met, error, show, join } = useMeetExchange();
  const [scanning, setScanning] = useState(false);
  const [typed, setTyped] = useState("");
  const typedCode = readCode(typed);

  // Opened by a scanned link: join that code. Otherwise show a fresh code of our own.
  useEffect(() => {
    const code = readCode(scannedCode);
    if (code) join(code);
    else void show();
  }, [scannedCode, join, show]);

  const joinCode = (code: string) => {
    setScanning(false);
    setTyped("");
    join(code);
  };

  if (phase === "done" && met) {
    return (
      <View style={styles.box}>
        <Text style={styles.heading}>{`You met ${met.name ?? "them"}`}</Text>
        <Text style={styles.note}>{doneText(met)}</Text>
        <Pressable onPress={() => void show()} style={styles.secondary} accessibilityRole="button">
          <Text style={styles.secondaryText}>Meet someone else</Text>
        </Pressable>
      </View>
    );
  }

  if (phase === "failed") {
    return (
      <View style={styles.box}>
        <Text style={styles.heading}>That did not work</Text>
        <Text style={[styles.note, styles.failed]}>{error}</Text>
        <Pressable onPress={() => void show()} style={styles.primary} accessibilityRole="button">
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const progress = PROGRESS[phase];
  if (progress || !myCode) {
    return (
      <View style={styles.box}>
        <ActivityIndicator color={palette.ink} />
        <Text style={styles.note}>{progress ?? (phase === "idle" ? "Preparing your code…" : "Looking for the other phone…")}</Text>
      </View>
    );
  }

  // Typing the other person's code works without a camera, so it is there next to the scanner and under your own code.
  const typeTheirCode = (
    <View style={styles.typeRow}>
      <TextInput
        style={styles.input}
        value={typed}
        onChangeText={setTyped}
        placeholder="or type their code"
        placeholderTextColor={palette.muted}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={12}
        accessibilityLabel="Their code"
      />
      <Pressable
        onPress={() => typedCode && joinCode(typedCode)}
        disabled={!typedCode}
        style={[styles.primary, styles.connect, !typedCode && styles.off]}
        accessibilityRole="button"
      >
        <Text style={styles.primaryText}>Connect</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={styles.page}>
      {scanning ? (
        <>
          <CodeScanner onCode={joinCode} />
          {typeTheirCode}
          <Pressable onPress={() => setScanning(false)} style={styles.secondary} accessibilityRole="button">
            <Text style={styles.secondaryText}>Show my code instead</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.qr}>
              <QRCode value={codeLink(myCode)} size={compact ? COMPACT_QR_SIZE : QR_SIZE} color={palette.ink} backgroundColor="#ffffff" ecl="M" />
            </View>
            <Text style={styles.code} accessibilityLabel={`Your code: ${myCode.split("").join(" ")}`}>
              {spaced(myCode)}
            </Text>
          </View>
          {!compact && (
            <Text style={styles.note}>
              When you meet someone, let them scan this. Your phones then swap your graphs directly, without Braive in between. The code is
              new every time you open this page.
            </Text>
          )}
          <Pressable onPress={() => setScanning(true)} style={styles.primary} accessibilityRole="button">
            <Text style={styles.primaryText}>Scan their code</Text>
          </Pressable>
          {typeTheirCode}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  box: { gap: 14, alignItems: "center", paddingVertical: 48 },
  card: { alignItems: "center", gap: 14, borderRadius: 24, paddingVertical: 24, backgroundColor: "#f1f3f7" },
  qr: { padding: 14, borderRadius: 18, backgroundColor: "#ffffff" },
  code: { fontFamily: fonts.mono, fontSize: 22, letterSpacing: 3, color: palette.ink },
  heading: { fontFamily: fonts.display, fontSize: 24, color: palette.ink, textAlign: "center" },
  note: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted, textAlign: "center" },
  failed: { color: palette.school },
  primary: { height: 48, alignItems: "center", justifyContent: "center", alignSelf: "stretch", borderRadius: 16, backgroundColor: palette.ink },
  primaryText: { fontFamily: fonts.bodySemibold, fontSize: 15, color: palette.surface },
  secondary: { height: 44, alignItems: "center", justifyContent: "center", alignSelf: "stretch" },
  secondaryText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: palette.ink },
  typeRow: { flexDirection: "row", gap: 8 },
  input: { flex: 1, height: 48, borderWidth: 1, borderColor: palette.line, borderRadius: 16, paddingHorizontal: 14, fontFamily: fonts.mono, fontSize: 16, color: palette.ink },
  connect: { alignSelf: "auto", paddingHorizontal: 18 },
  off: { opacity: 0.35 },
});
