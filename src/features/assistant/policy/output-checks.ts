const LINK = /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(com|net|org|io|ai|app|dev|co|me|ly|gg|nl|br)\b/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /\+?\d[\d\s().-]{7,}\d/;

// Why a short message from the assistant can't be shown, or null when it can. A suggestion stays a short message:
// no links, emails or phone numbers, so a manipulated prompt can't turn it into something to click or contact.
export function checkShortMessage(text: string, maxChars: number): string | null {
  const message = text.trim();
  if (message === "") return "The suggestion was empty.";
  if (message.length > maxChars) return "The suggestion was too long.";
  if (LINK.test(message)) return "The suggestion contained a link.";
  if (EMAIL.test(message)) return "The suggestion contained an email address.";
  if (PHONE.test(message)) return "The suggestion contained a phone number.";
  return null;
}
