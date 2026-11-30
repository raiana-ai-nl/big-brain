import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { OnboardingStories } from "@/features/onboarding/OnboardingStories";

export default function Index() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      <OnboardingStories />
    </>
  );
}
