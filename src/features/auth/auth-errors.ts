const MESSAGES: Record<string, string> = {
  "auth/invalid-phone-number": "Enter your number with the country code, like +31 6 12345678.",
  "auth/missing-phone-number": "Enter your phone number.",
  "auth/invalid-verification-code": "That code is not right. Check the SMS and try again.",
  "auth/missing-verification-code": "Enter the 6-digit code from the SMS.",
  "auth/code-expired": "That code has expired. Send a new one.",
  "auth/session-expired": "That code has expired. Send a new one.",
  "auth/too-many-requests": "Too many attempts. Try again in a few minutes.",
  "auth/quota-exceeded": "We can't send more codes right now. Try again later.",
  "auth/network-request-failed": "No connection. Check your internet and try again.",
  "auth/operation-not-allowed": "Phone sign-in is not turned on for this app yet.",
};

const FALLBACK = "Something went wrong. Try again.";

export function authErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  return MESSAGES[code] ?? FALLBACK;
}
