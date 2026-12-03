import { LanguageModelError, type LanguageModelErrorCode } from "expo-ai";

import { AssistantPolicyError } from "../policy/policy-error";

const MESSAGES: Partial<Record<LanguageModelErrorCode, string>> = {
  ERR_MODEL_UNAVAILABLE: "This phone can't run the on-device model.",
  ERR_MODEL_NOT_READY: "The on-device model isn't ready. Check that Apple Intelligence is on.",
  ERR_TIMEOUT: "That took too long. Try again.",
  ERR_APP_BACKGROUND: "The app went to the background. Try again.",
  ERR_CONTEXT_WINDOW_EXCEEDED: "There was too much to read at once.",
  ERR_UNSUPPORTED_LANGUAGE: "The on-device model doesn't support this language.",
  ERR_MODEL_REFUSAL: "The model wouldn't write this one. Try again.",
  ERR_RATE_LIMITED: "The model is busy. Try again in a moment.",
};
const FALLBACK = "Couldn't get an answer from the on-device model. Try again.";
const BLOCKED = "That suggestion didn't pass a safety check. Try again.";

// A short message a person can read, for any failure from the on-device model.
export function describeAssistantError(error: unknown): string {
  if (error instanceof AssistantPolicyError) return BLOCKED;
  if (error instanceof LanguageModelError) return MESSAGES[error.code] ?? FALLBACK;
  return FALLBACK;
}

export const isCancelled = (error: unknown) => error instanceof LanguageModelError && error.code === "ERR_ABORTED";
