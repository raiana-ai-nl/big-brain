import * as DocumentPicker from "expo-document-picker";
import { extractPdfRows } from "../../modules/pdf-rows";
import { parseLinkedInRows } from "./parse";
import type { Profile } from "./types";

// Upload PDF -> pick the file -> PDFKit rows -> LinkedIn rules -> a Profile to review.
// Returns null when the user closes the picker. Nothing is saved here; the PDF itself never leaves the phone.
export async function readProfilePdf(): Promise<Profile | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: "application/pdf" });
  if (picked.canceled) return null;
  const rows = await extractPdfRows(picked.assets[0].uri);
  return parseLinkedInRows(rows);
}

// True when the parser found nothing usable, e.g. a CV that is not a LinkedIn export.
export function isEmptyProfile(profile: Profile): boolean {
  return !profile.name && profile.roles.length === 0 && profile.studies.length === 0 && profile.skills.length === 0;
}
