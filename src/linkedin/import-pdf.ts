import * as DocumentPicker from "expo-document-picker";
import { extractPdfRows } from "../../modules/pdf-rows";
import { parseLinkedInRows } from "./parse";
import { saveProfile } from "./profile-graph";
import type { Profile } from "./types";

// Upload PDF -> pick the file -> PDFKit rows -> LinkedIn rules -> the phone's Relate store.
// Returns null when the user closes the picker. The PDF itself never leaves the phone.
export async function importLinkedInPdf(): Promise<Profile | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: "application/pdf" });
  if (picked.canceled) return null;
  const rows = await extractPdfRows(picked.assets[0].uri);
  const profile = parseLinkedInRows(rows);
  await saveProfile(profile);
  return profile;
}
