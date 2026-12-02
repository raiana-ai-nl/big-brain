import {
  AuthorizationStatus,
  getAPNSToken,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  requestPermission,
} from "@react-native-firebase/messaging";

import { announceMatchesChanged } from "@/features/home/match-updates";
import { bigBrain } from "@/lib/big-brain-api";

import { registerForPush } from "../../../modules/push-register";

type Push = { data?: Record<string, unknown> } | null;

const APPLE_TOKEN_TIMEOUT_MS = 5_000;
const POLL_MS = 500;

// Apple's token arrives a moment after registering; Firebase cannot issue its own token before that.
async function waitForAppleToken(messaging: ReturnType<typeof getMessaging>): Promise<boolean> {
  for (let waited = 0; waited < APPLE_TOKEN_TIMEOUT_MS; waited += POLL_MS) {
    if (await getAPNSToken(messaging)) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
}

// Asks for notification permission and returns this phone's push token.
// Null when the user says no or the phone cannot get a token, so joining still works.
export async function pushToken(): Promise<string | null> {
  try {
    const messaging = getMessaging();
    const status = await requestPermission(messaging);
    if (status !== AuthorizationStatus.AUTHORIZED && status !== AuthorizationStatus.PROVISIONAL) return null;
    // The Firebase library does not do this on Apple Silicon simulators.
    await registerForPush();
    if (!(await waitForAppleToken(messaging))) return null;
    return await getToken(messaging);
  } catch {
    return null;
  }
}

// Tells Big Brain that this phone received the push for a match or a meetup invite. A failure is not worth showing.
async function confirmReceived(push: Push, deviceId: string): Promise<void> {
  const { matchId, meetupId, event } = push?.data ?? {};
  try {
    if (event === "MEETUP_INVITE" && typeof meetupId === "string") {
      await bigBrain("POST", `/meetups/${encodeURIComponent(meetupId)}/received`, { deviceId });
      return;
    }
    // A chat message needs no receipt: the chat itself shows it arrived.
    if (event === "MATCH_MESSAGE") return;
    if (typeof matchId !== "string" || typeof event !== "string") return;
    await bigBrain("POST", `/matches/${encodeURIComponent(matchId)}/received`, { deviceId, event });
  } catch {
    // Nothing to do: the server just keeps the push as not confirmed.
  }
}

// Confirms match and meetup pushes that arrive while the app is open, or that the user tapped to open it,
// and reloads the matches lists on a match push.
// A tapped match push also calls `onOpen` with its match id and event, so the app can show that match or its chat.
// Returns the function that stops listening.
export function watchMatchPushes(deviceId: string, onOpen?: (matchId: string, event: unknown) => void): () => void {
  const messaging = getMessaging();
  const confirm = (push: Push) => {
    if (typeof push?.data?.matchId === "string") announceMatchesChanged();
    return confirmReceived(push, deviceId);
  };
  const open = (push: Push) => {
    void confirm(push);
    const matchId = push?.data?.matchId;
    if (onOpen && typeof matchId === "string") onOpen(matchId, push?.data?.event);
  };
  void getInitialNotification(messaging).then(open);
  const stops = [onMessage(messaging, confirm), onNotificationOpenedApp(messaging, open)];
  return () => stops.forEach((stop) => stop());
}
