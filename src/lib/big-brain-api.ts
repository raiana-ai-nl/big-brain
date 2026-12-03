import { getIdToken } from "@react-native-firebase/auth";
import type { File } from "expo-file-system";

import { auth } from "@/lib/firebase";

// The hosted sandbox server on the local network. Its HTTPS certificate comes from a private CA,
// which each phone or simulator has to trust once. Override with EXPO_PUBLIC_BIG_BRAIN_URL.
const BASE_URL = process.env.EXPO_PUBLIC_BIG_BRAIN_URL ?? "https://raiana-bigbrain.local:8443";

type ApiError = { code?: string; message?: string };

const UNREACHABLE = `Cannot reach Big Brain at ${BASE_URL}. Is this phone on the same network, and does it trust the server's CA?`;

async function bearer(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before talking to Big Brain");
  return `Bearer ${await getIdToken(user)}`;
}

function failure(status: number, json: ApiError): Error {
  return new Error(`${status} ${json.code ?? ""}: ${json.message ?? "request failed"}`);
}

// Calls the Big Brain API as the signed-in user. Throws with the server's own message on an error status.
export async function bigBrain<T>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
  const authorization = await bearer();
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api/v1${path}`, {
      method,
      headers: { authorization, ...(body ? { "content-type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error(UNREACHABLE);
  }
  const json = (await response.json()) as T & ApiError;
  if (!response.ok) throw failure(response.status, json);
  return json;
}

// POSTs a file as the raw request body (native upload, nothing read into JavaScript) and returns the JSON answer.
export async function bigBrainUpload<T>(path: string, file: File, contentType: string, signal?: AbortSignal): Promise<T> {
  const authorization = await bearer();
  let result: Awaited<ReturnType<File["upload"]>>;
  try {
    result = await file.upload(`${BASE_URL}/api/v1${path}`, {
      httpMethod: "POST",
      // Not the default background session: in expo-file-system 58.0.15 creating it on the module's
      // queue trips a main-thread assertion and crashes the app (NetworkTaskSessionManager.createBackgroundSession).
      sessionType: "foreground",
      headers: { authorization, "content-type": contentType },
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(UNREACHABLE);
  }
  let json: T & ApiError;
  try {
    json = JSON.parse(result.body) as T & ApiError;
  } catch {
    throw new Error(`${result.status}: unexpected answer from Big Brain`);
  }
  if (result.status < 200 || result.status >= 300) throw failure(result.status, json);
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

const PUBLIC_TIMEOUT_MS = 8000;

// GETs one of Big Brain's open endpoints (no sign-in, aggregate data only), such as the live event status.
export async function bigBrainPublic<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PUBLIC_TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE_URL}${path}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`${response.status}: Big Brain did not answer ${path}`);
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof Error && /^\d{3}:/.test(error.message)) throw error;
    throw new Error(UNREACHABLE);
  } finally {
    clearTimeout(timer);
  }
}
