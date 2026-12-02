// Plain type aliases (not interfaces) so values pass straight into Relate query parameters.
export type Dates = {
  dates: string | null; // as printed, without the relative "(8 months)"
  start: string | null; // "2026-04" or "2002"
  end: string | null;
  current: boolean;
};

export type Role = Dates & {
  company: string | null;
  title: string;
  location: string | null;
  description: string | null;
  order: number;
};

export type Study = Dates & {
  school: string;
  degree: string | null;
  field: string | null;
  order: number;
};

export type Language = { name: string; proficiency: string | null };

export type Profile = {
  id: string | null;
  name: string | null;
  headline: string | null;
  location: string | null;
  summary: string | null;
  email: string | null;
  linkedinUrl: string | null;
  otherContacts: string[];
  skills: string[];
  languages: Language[];
  certifications: string[];
  honors: string[];
  publications: string[];
  patents: string[];
  roles: Role[];
  studies: Study[];
  unparsed: Record<string, string[]>;
};

export type ListKey = "skills" | "certifications" | "honors" | "publications" | "patents";

// What the person adds after reading the PDF: topics to talk about, what they are looking for,
// and which of their skills they added themselves (a new PDF keeps those).
export type ProfileExtras = { interests: string[]; goals: string[]; ownSkills: string[] };
