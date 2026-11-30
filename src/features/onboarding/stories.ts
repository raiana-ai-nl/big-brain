import { STORY_ONE_DURATION } from "./story-one/cues";
import { StoryOne } from "./story-one/StoryOne";
import type { Story } from "./story-types";
import { STORY_TWO_DURATION } from "./story-two/cues";
import { StoryTwo } from "./story-two/StoryTwo";
import { STORY_THREE_DURATION } from "./story-three/cues";
import { StoryThree } from "./story-three/StoryThree";

export const STORIES: Story[] = [
  { id: "your-graph", step: "STEP 1 · YOUR GRAPH", durationSeconds: STORY_ONE_DURATION, Content: StoryOne },
  { id: "join", step: "STEP 2 · JOIN THE BIG BRAIN", durationSeconds: STORY_TWO_DURATION, Content: StoryTwo },
  { id: "matches", step: "STEP 3 · FIND YOUR MATCHES", durationSeconds: STORY_THREE_DURATION, Content: StoryThree },
];
