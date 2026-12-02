import { nameKey } from "@/linkedin/profile-graph";
import type { Profile } from "@/linkedin/types";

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

// The skills the person typed in themselves, on top of the ones read from their PDF.
export function addedSkills(skills: string[], fromPdf: string[]): string[] {
  const read = new Set(fromPdf.map(nameKey));
  return skills.filter((skill) => !read.has(nameKey(skill)));
}

export function readyToSave(profile: Profile): Profile {
  const name = profile.name?.trim() || null;
  return { ...profile, name, id: profile.id ?? nameKey(name) };
}
