import type { ComponentType } from "react";
import type { SharedValue } from "react-native-reanimated";

export type StoryContentProps = {
  time: SharedValue<number>;
};

export type Story = {
  id: string;
  step: string;
  durationSeconds: number;
  Content: ComponentType<StoryContentProps>;
};
