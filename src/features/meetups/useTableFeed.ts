import { useMemo } from "react";

import { useMeetupFeed, type Meetup } from "@/features/home/useMeetups";

import { exampleMeetups } from "./meetup-examples";

type TableFeed = { meetups: Meetup[]; loading: boolean; failed: boolean; examples: boolean; refresh: () => Promise<void> };

// The tables for the Meetings tab and the table page. In a development build with no real table yet (none placed,
// or the server out of reach) it shows example tables instead, so the design can be seen and built against.
export function useTableFeed(): TableFeed {
  const feed = useMeetupFeed();
  const examples = __DEV__ && !feed.loading && feed.meetups.length === 0;
  const meetups = useMemo(() => (examples ? exampleMeetups() : feed.meetups), [examples, feed.meetups]);
  return { ...feed, meetups, failed: examples ? false : feed.failed, examples };
}
