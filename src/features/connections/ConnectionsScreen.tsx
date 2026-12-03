import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/features/home/icons";
import { useTabBarSpace } from "@/features/home/TabBar";
import { dayLabel } from "@/features/matches/match-format";
import { fonts, palette } from "@/features/onboarding/theme";
import { nameKey } from "@/linkedin/profile-graph";

import { ConnectionCard } from "./ConnectionCard";
import { addExampleConnection } from "./example-connection";
import type { Connection } from "./connections";
import { useConnections } from "./useConnections";

const MY_CODE_ROUTE = "/my-code";
const PERSON_ROUTE = "/connection/[id]";

function matches(connection: Connection, search: string): boolean {
  const wanted = nameKey(search) ?? "";
  if (!wanted) return true;
  return [connection.name, connection.headline, ...connection.interests, ...connection.skills].some((text) => (nameKey(text) ?? "").includes(wanted));
}

function byDay(connections: Connection[]): { label: string; people: Connection[] }[] {
  const groups: { label: string; people: Connection[] }[] = [];
  connections.forEach((connection) => {
    const label = connection.metAt ? dayLabel(connection.metAt) : "earlier";
    const last = groups[groups.length - 1];
    if (last?.label === label) last.people.push(connection);
    else groups.push({ label, people: [connection] });
  });
  return groups;
}

// Connections: everyone you swapped graphs with by scanning codes, newest first, all read from this phone.
export function ConnectionsScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const router = useRouter();
  const { connections, mine, loading, reload } = useConnections();
  const [search, setSearch] = useState("");
  const shown = connections.filter((c) => matches(c, search));
  const open = (id: string) => router.push({ pathname: PERSON_ROUTE, params: { id } });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: bottomSpace }} keyboardDismissMode="on-drag">
      <View style={[styles.pad, styles.head]}>
        <View>
          <Text style={styles.title}>Connections</Text>
          <Text style={styles.sum}>{`people you met · ${connections.length}`}</Text>
        </View>
        {/* The same round code button as on an event's page; here it opens straight on the scanner. */}
        <Pressable
          onPress={() => router.push({ pathname: MY_CODE_ROUTE, params: { scan: "1" } })}
          style={({ pressed }) => [styles.scan, pressed && styles.scanPressed]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Scan someone's code"
        >
          <Icon name="qr" size={17} />
        </Pressable>
      </View>
      {connections.length > 0 && (
        <TextInput
          style={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder="Search people, skills, interests"
          placeholderTextColor={palette.muted}
          autoCorrect={false}
          clearButtonMode="while-editing"
          accessibilityLabel="Search connections"
        />
      )}
      {!loading && connections.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No connections yet. When you meet someone, scan each other’s code: your phones swap graphs and they show up here.</Text>
          <Pressable style={styles.emptyButton} onPress={() => router.push(MY_CODE_ROUTE)} accessibilityRole="button">
            <Text style={styles.emptyButtonText}>Open my code</Text>
          </Pressable>
          {__DEV__ && (
            <Pressable onPress={() => void addExampleConnection().then(reload)} accessibilityRole="button">
              <Text style={styles.devText}>Add an example connection (dev)</Text>
            </Pressable>
          )}
        </View>
      )}
      {connections.length > 0 && shown.length === 0 && <Text style={styles.note}>Nobody matches that search.</Text>}
      {byDay(shown).map((group) => (
        <View key={group.label}>
          <Text style={styles.day}>{group.label}</Text>
          {group.people.map((connection) => (
            <ConnectionCard key={connection.id} connection={connection} mine={mine} onPress={() => open(connection.id)} />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  pad: { paddingHorizontal: 22 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  scan: { width: 38, height: 38, borderRadius: 19, marginTop: 8, backgroundColor: "#ffffff", borderWidth: 1, borderColor: palette.line, alignItems: "center", justifyContent: "center" },
  scanPressed: { opacity: 0.7, transform: [{ scale: 0.95 }] },
  title: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: -1, color: palette.ink, marginTop: 8 },
  sum: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted, marginTop: 6 },
  search: { marginTop: 16, marginHorizontal: 22, height: 42, borderRadius: 14, backgroundColor: "#f1f3f7", paddingHorizontal: 14, fontFamily: fonts.body, fontSize: 14, color: palette.ink },
  day: { fontFamily: fonts.mono, fontSize: 11, color: palette.muted, marginTop: 20, marginBottom: 8, marginHorizontal: 22 },
  note: { marginTop: 18, marginHorizontal: 22, fontFamily: fonts.body, fontSize: 14, color: palette.muted },
  empty: { marginTop: 18, marginHorizontal: 22, gap: 12, borderWidth: 1, borderColor: palette.line, borderStyle: "dashed", borderRadius: 18, padding: 16 },
  emptyText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
  emptyButton: { height: 42, borderRadius: 14, backgroundColor: palette.ink, alignItems: "center", justifyContent: "center" },
  emptyButtonText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: palette.surface },
  devText: { fontFamily: fonts.mono, fontSize: 12, color: "#8a5512", textAlign: "center", paddingVertical: 4 },
});
