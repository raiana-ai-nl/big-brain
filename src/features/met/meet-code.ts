// The code one person shows and the other scans or types: 8 letters and digits, without 0/O and 1/I.
const CODE = /^[A-HJ-NP-Z2-9]{8}$/;
const LINK = "bigbrain://my-code?code=";

// What the QR code holds: a link that opens this app on "My code" with the code filled in.
export const codeLink = (code: string) => `${LINK}${code}`;

// "ABCD-EFGH", easier to read out.
export const spaced = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

// The code in a scanned link or in what someone typed ("abcd efgh", "ABCD-EFGH"), or null when it is not one.
export function readCode(input: string | undefined): string | null {
  if (!input) return null;
  const raw = /[?&]code=([^&#]+)/.exec(input)?.[1] ?? input;
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return CODE.test(code) ? code : null;
}
