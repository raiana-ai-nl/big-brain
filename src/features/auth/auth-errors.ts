const MESSAGES: Record<string, string> = {
  "auth/email-already-in-use": "This email already has an account. Sign in instead.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/invalid-credential": "Email or password is wrong.",
  "auth/wrong-password": "Email or password is wrong.",
  "auth/user-not-found": "Email or password is wrong.",
  "auth/account-exists-with-different-credential": "This email already signs in another way. Use that method instead.",
  "auth/too-many-requests": "Too many attempts. Try again in a few minutes.",
  "auth/network-request-failed": "No connection. Check your internet and try again.",
  "auth/operation-not-allowed": "This sign-in method is not turned on for this app yet.",
};

const FALLBACK = "Something went wrong. Try again.";

export function authErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  return MESSAGES[code] ?? FALLBACK;
}
