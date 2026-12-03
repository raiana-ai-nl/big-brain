import { Stack, useLocalSearchParams } from "expo-router";

import { PersonScreen } from "@/features/connections/PersonScreen";

// One person from Connections, opened from the list or from "You're connected".
export default function Connection() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <PersonScreen key={id} id={id} />
    </>
  );
}
