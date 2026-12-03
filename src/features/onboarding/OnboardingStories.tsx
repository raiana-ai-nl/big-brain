import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { STORIES } from "./stories";
import { markStoriesSeen } from "./stories-seen";
import { StoryPlayer } from "./StoryPlayer";
import { palette } from "./theme";
import { useOnboardingFonts } from "./useOnboardingFonts";

const LOGIN_ROUTE = "/login";
const BAR_COUNT = STORIES.length + 1;

export function OnboardingStories() {
  const fontsLoaded = useOnboardingFonts();
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);

  const finish = useCallback(() => {
    markStoriesSeen();
    router.replace(LOGIN_ROUTE);
  }, [router]);

  const next = useCallback(() => {
    if (index === STORIES.length - 1) {
      finish();
      return;
    }
    setIndex(index + 1);
  }, [finish, index]);

  const previous = useCallback(() => {
    if (index === 0) {
      setRun(run + 1);
      return;
    }
    setIndex(index - 1);
  }, [index, run]);

  if (!fontsLoaded) return <View style={styles.blank} />;

  return (
    <StoryPlayer
      key={`${index}-${run}`}
      story={STORIES[index]}
      index={index}
      count={BAR_COUNT}
      onNext={next}
      onPrevious={previous}
      onSkip={finish}
    />
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: palette.surface },
});
