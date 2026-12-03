import { Redirect, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { OnboardingStories } from "@/features/onboarding/OnboardingStories";
import { haveSeenStories, markStoriesSeen } from "@/features/onboarding/stories-seen";
import { useAuthSession } from "@/lib/useAuthSession";

const HOME_ROUTE = "/home";
const LOGIN_ROUTE = "/login";

export default function Index() {
  const { user, isLoading } = useAuthSession();
  const [seenStories] = useState(haveSeenStories);

  // Someone signed in is past the stories, including people who installed before this was remembered.
  useEffect(() => {
    if (user) markStoriesSeen();
  }, [user]);

  if (user) return <Redirect href={HOME_ROUTE} />;
  // The stories play once per install; after that, opening the app signed out goes straight to sign in.
  if (!isLoading && seenStories) return <Redirect href={LOGIN_ROUTE} />;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      {isLoading ? <View /> : <OnboardingStories />}
    </>
  );
}
