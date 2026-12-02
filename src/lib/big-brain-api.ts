import { getIdToken } from "@react-native-firebase/auth";

import { auth } from "@/lib/firebase";

// The hosted sandbox server on the local network. Its HTTPS certificate comes from a private CA,
// which each phone or simulator has to trust once. Override with EXPO_PUBLIC_BIG_BRAIN_URL.
const BASE_URL = process.env.EXPO_PUBLIC_BIG_BRAIN_URL ?? "https://raiana-bigbrain.local:8443";

type ApiError = { code?: string; message?: string };

// Calls the Big Brain API as the signed-in user. Throws with the server's own message on an error status.
export async function bigBrain<T>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before talking to Big Brain");
  const token = await getIdToken(user);
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api/v1${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error(`Cannot reach Big Brain at ${BASE_URL}. Is this phone on the same network, and does it trust the server's CA?`);
  }
  const json = (await response.json()) as T & ApiError;
  if (!response.ok) throw new Error(`${response.status} ${json.code ?? ""}: ${json.message ?? "request failed"}`);
  return json;
}

const READY_PATH = "/ready";

// True when the Big Brain answers its open readiness probe in time. Needs no sign-in and sends no data.
export async function isBigBrainReachable(timeoutMs: number): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${BASE_URL}${READY_PATH}`, { signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
