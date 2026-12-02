import { syncProfileChange } from "@/features/big-brain/sync-profile";
import { readyToSave } from "@/features/build-graph/profile-edits";
import { isEmptyProfile, pickLinkedInProfile } from "@/linkedin/import-pdf";
import { keepOwnChoices, saveMyList, type EditableList, type MyProfile } from "@/linkedin/my-profile";
import { nameKey, saveProfile } from "@/linkedin/profile-graph";

export type Notice = { title: string; body: string; tone: "done" | "problem" };

const SYNCED = "Your graph on the Big Brain is up to date.";
const NOT_SYNCED = "Saved on this phone. It reaches the Big Brain next time you're on the event Wi‑Fi.";
const NOTHING_FOUND = "We couldn't read a profile from this file. Use the PDF from LinkedIn's \"Save to PDF\".";
const READ_FAILED = "We couldn't open this PDF. Try another file.";

// Skills the person added themselves: the ones they had marked before, plus any new one they typed now.
function ownSkillsAfterEdit(profile: MyProfile, skills: string[]): string[] {
  const before = new Set(profile.skills.map(nameKey));
  const own = new Set(profile.ownSkills.map(nameKey));
  return skills.filter((skill) => own.has(nameKey(skill)) || !before.has(nameKey(skill)));
}

// Sends the phone's graph to Big Brain after a change and says how it went.
export async function sendToBigBrain(personId: string, title: string, lead = ""): Promise<Notice> {
  const synced = await syncProfileChange(personId);
  return { title, body: `${lead}${synced ? SYNCED : NOT_SYNCED}`, tone: "done" };
}

// Saves one edited list on the phone.
export async function saveListChange(profile: MyProfile, list: EditableList, items: string[]): Promise<void> {
  const ownSkills = list === "skills" ? ownSkillsAfterEdit(profile, items) : [];
  await saveMyList(profile.personId, list, items, ownSkills);
}

export type PdfOutcome = "cancelled" | "saved" | Notice;

// Reads a new LinkedIn PDF and replaces the LinkedIn part of the graph on the phone, keeping the person's own choices.
export async function readNewPdf(profile: MyProfile, ownerUid: string | undefined): Promise<PdfOutcome> {
  let read;
  try {
    read = await pickLinkedInProfile();
  } catch {
    return { title: "Couldn't read the PDF", body: READ_FAILED, tone: "problem" };
  }
  if (!read) return "cancelled";
  if (isEmptyProfile(read)) return { title: "Couldn't read the PDF", body: NOTHING_FOUND, tone: "problem" };
  const { profile: next, extras } = keepOwnChoices(readyToSave(read), profile);
  await saveProfile(next, extras, ownerUid);
  return "saved";
}
