import { nameKey } from "@/linkedin/profile-graph";
import type { Language, Profile } from "@/linkedin/types";

export function withoutIndex<T>(items: T[], index: number): T[] {
  return items.filter((_, i) => i !== index);
}

export function addUnique(items: string[], value: string): string[] {
  const clean = value.trim();
  if (!clean) return items;
  const key = nameKey(clean);
  return items.some((item) => nameKey(item) === key) ? items : [...items, clean];
}

export function toggle(items: string[], value: string): string[] {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

export function addLanguage(languages: Language[], name: string): Language[] {
  const clean = name.trim();
  if (!clean || languages.some((l) => nameKey(l.name) === nameKey(clean))) return languages;
  return [...languages, { name: clean, proficiency: null }];
}

// The person's id comes from the LinkedIn URL or the parsed name; fall back to the name they typed.
export function readyToSave(profile: Profile): Profile {
  const name = profile.name?.trim() || null;
  return { ...profile, name, id: profile.id ?? nameKey(name) };
}

export function datesLabel(dates: string | null, current: boolean): string | null {
  if (dates) return dates;
  return current ? "Current" : null;
}
