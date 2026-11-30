import * as DocumentPicker from "expo-document-picker";
import { extractPdfRows } from "../../modules/pdf-rows";
import { parseLinkedInRows } from "./parse";
import type { Profile } from "./types";

// Upload PDF -> pick the file -> PDFKit rows -> LinkedIn rules. Nothing is saved yet:
// the caller shows the profile first, then calls saveProfile. Returns null when the picker is closed.
export async function pickLinkedInProfile(): Promise<Profile | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: "application/pdf" });
  if (picked.canceled) return null;
  const rows = await extractPdfRows(picked.assets[0].uri);
  return parseLinkedInRows(rows);
}

export function isEmptyProfile(profile: Profile): boolean {
  return !profile.name && profile.roles.length === 0 && profile.studies.length === 0 && profile.skills.length === 0;
}
