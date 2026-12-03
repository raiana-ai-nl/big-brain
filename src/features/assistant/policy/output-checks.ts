const LINK = /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(com|net|org|io|ai|app|dev|co|me|ly|gg|nl|br)\b/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /\+?\d[\d\s().-]{7,}\d/;

// Why a post from the assistant can't be shown, or null when it can. Longer than a message and it may end in
// hashtags, but still nothing to click or contact: the person copies it to another app themselves.
export function checkPost(text: string, maxChars: number): string | null {
  const post = text.trim();
  if (post === "") return "The post was empty.";
  if (post.length > maxChars) return "The post was too long.";
  if (LINK.test(post)) return "The post contained a link.";
  if (EMAIL.test(post)) return "The post contained an email address.";
  if (PHONE.test(post)) return "The post contained a phone number.";
  return null;
}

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
