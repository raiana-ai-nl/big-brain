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

export type PushTarget = { kind: "match" | "chat" | "meetup"; id: string };

const MESSAGE_EVENT = "MATCH_MESSAGE";

// What a tapped push should open: the meetup for an invite, the chat for a message, otherwise the match.
function targetOf(push: Push): PushTarget | null {
  const { matchId, meetupId, event } = push?.data ?? {};
  if (typeof meetupId === "string") return { kind: "meetup", id: meetupId };
  if (typeof matchId !== "string") return null;
  return { kind: event === MESSAGE_EVENT ? "chat" : "match", id: matchId };
}

// Confirms match and meetup pushes that arrive while the app is open, or that the user tapped to open it,
// and reloads the lists that show them. A tapped push also calls `onOpen` with what it is about, so the app can show it.
// Returns the function that stops listening.
export function watchMatchPushes(deviceId: string, onOpen?: (target: PushTarget) => void): () => void {
  const messaging = getMessaging();
  const confirm = (push: Push) => {
    if (targetOf(push)) announceMatchesChanged();
    return confirmReceived(push, deviceId);
  };
  const open = (push: Push) => {
    void confirm(push);
    const target = targetOf(push);
    if (onOpen && target) onOpen(target);
  };
  void getInitialNotification(messaging).then(open);
  const stops = [onMessage(messaging, confirm), onNotificationOpenedApp(messaging, open)];
  return () => stops.forEach((stop) => stop());
}
