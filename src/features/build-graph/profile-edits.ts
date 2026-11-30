import { nameKey } from "@/linkedin/profile-graph";
import type { Language, Profile, Role, Study } from "@/linkedin/types";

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

export function emptyProfile(): Profile {
  return {
    id: null,
    name: null,
    headline: null,
    location: null,
    summary: null,
    email: null,
    linkedinUrl: null,
    otherContacts: [],
    skills: [],
    languages: [],
    certifications: [],
    honors: [],
    publications: [],
    patents: [],
    roles: [],
    studies: [],
    unparsed: {},
  };
}

const UNDATED = { dates: null, start: null, end: null, current: false };

function nextOrder(items: { order: number }[]): number {
  return items.reduce((highest, item) => Math.max(highest, item.order + 1), 0);
}

export function addRole(roles: Role[], title: string, company: string): Role[] {
  const cleanTitle = title.trim();
  if (!cleanTitle) return roles;
  return [...roles, { ...UNDATED, title: cleanTitle, company: company.trim() || null, location: null, description: null, order: nextOrder(roles) }];
}

export function addStudy(studies: Study[], school: string, degree: string): Study[] {
  const cleanSchool = school.trim();
  if (!cleanSchool) return studies;
  return [...studies, { ...UNDATED, school: cleanSchool, degree: degree.trim() || null, field: null, order: nextOrder(studies) }];
}
