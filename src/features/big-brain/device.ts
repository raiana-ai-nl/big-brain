import Constants from "expo-constants";
import { Platform } from "react-native";

import { bigBrain } from "@/lib/big-brain-api";

import { query } from "../../../modules/relate-store";
import { pushToken } from "./push";

// The device as Big Brain returns it (the fields this app uses).
export type RegisteredDevice = { id: string; name: string; active: boolean; registeredAt: string; hasPushToken: boolean };

// This install's id: created once and kept in the phone's Relate store, outside the profile graph.
export async function deviceId(): Promise<string> {
  const [row] = await query(
    "MERGE (d:AppDevice {key: 'self'}) ON CREATE SET d.deviceId = randomUUID() RETURN d.deviceId AS deviceId",
  );
  return row.deviceId as string;
}

// "Join Big Brain": registers this phone for the signed-in user. Safe to repeat; pass the
// person's id once their profile graph exists so the server can link the phone to them.
export async function joinBigBrain(personId?: string): Promise<RegisteredDevice> {
  // Asks for notification permission the first time; without a token the phone just gets no pushes.
  const token = await pushToken();
  return bigBrain<RegisteredDevice>("POST", "/devices/register", {
    deviceId: await deviceId(),
    name: (Constants.deviceName ?? "iPhone").slice(0, 100),
    platform: Platform.OS === "ios" || Platform.OS === "android" || Platform.OS === "web" ? Platform.OS : "other",
    ...(Constants.expoConfig?.version ? { appVersion: Constants.expoConfig.version } : {}),
    ...(personId ? { personId } : {}),
    ...(token ? { pushToken: token } : {}),
  });
}
