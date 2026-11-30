import { Redirect, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { OnboardingStories } from "@/features/onboarding/OnboardingStories";
import { useAuthSession } from "@/lib/useAuthSession";

const HOME_ROUTE = "/home";

export default function Index() {
  const { user, isLoading } = useAuthSession();

  if (user) return <Redirect href={HOME_ROUTE} />;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      {isLoading ? <View /> : <OnboardingStories />}
    </>
  );
}
