import type { PdfRow } from "../../modules/pdf-rows";
import type { Dates, Language, ListKey, Profile, Role, Study } from "./types";

// Layout of LinkedIn's "Save to PDF" template, measured on a real export.
const SIDEBAR_MAX_X = 200;
const SIZE = { name: 26, heading: 15.75, sideHeading: 13, company: 12, title: 11.5, footer: 9 };
const SIDE_SECTIONS: Record<string, "contact" | "languages" | ListKey> = {
  Contact: "contact",
  "Top Skills": "skills",
  Languages: "languages",
  Certifications: "certifications",
  "Honors-Awards": "honors",
  Publications: "publications",
  Patents: "patents",
};
const MONTHS = ["january", "february", "march", "april", "may", "june", "july",
  "august", "september", "october", "november", "december"];

type Line = { page: number; y: number; size: number; text: string; gap: number };
type Section = { heading: string | null; lines: Line[] };

const near = (a: number, b: number) => Math.abs(a - b) < 0.3;

// PDF text rows (from the pdf-rows module) -> profile. Rules are shared with relate-test's pdf.js version.
export function parseLinkedInRows(pdfRows: PdfRow[]): Profile {
  const { side, main } = readLines(pdfRows);
  const [header, ...mainSections] = splitSections(main, SIZE.heading);

  const profile: Profile = {
    id: null, name: null, headline: null, location: null, summary: null,
    email: null, linkedinUrl: null, otherContacts: [],
    skills: [], languages: [], certifications: [], honors: [], publications: [], patents: [],
    roles: [], studies: [], unparsed: {},
  };
  Object.assign(profile, parseHeader(header.lines));

  for (const { heading, lines } of splitSections(side, SIZE.sideHeading)) {
    const key = heading ? SIDE_SECTIONS[heading] : undefined;
    const items = sideItems(lines);
    if (key === "contact") Object.assign(profile, parseContact(items));
    else if (key === "languages") profile.languages = items.map(parseLanguage);
    else if (key) profile[key] = items;
    else if (heading) profile.unparsed[heading] = items;
  }
  for (const { heading, lines } of mainSections) {
    if (heading === "Summary") profile.summary = lines.map((l) => l.text).join("\n");
    else if (heading === "Experience") profile.roles = parseExperience(lines);
    else if (heading === "Education") profile.studies = parseEducation(lines);
    else if (heading) profile.unparsed[heading] = lines.map((l) => l.text);
  }
  profile.id = profile.linkedinUrl?.match(/\/in\/([^/?#]+)/)?.[1] ?? profile.name;
  return profile;
}

// Text rows -> visual lines per column, in reading order across pages.
function readLines(pdfRows: PdfRow[]) {
  const side: Line[] = [], main: Line[] = [];
  const pages = [...new Set(pdfRows.map((r) => r.page))].sort((a, b) => a - b);
  for (const p of pages) {
    const rows = new Map<string, { side: boolean; y: number; size: number; items: { x: number; str: string }[] }>();
    for (const { page, size, x, y, text } of pdfRows) {
      if (page !== p || !text.trim()) continue;
      if (near(size, SIZE.footer)) continue;
      const isSide = x < SIDEBAR_MAX_X;
      const key = `${isSide}:${Math.round(y)}`;
      if (!rows.has(key)) rows.set(key, { side: isSide, y, size, items: [] });
      rows.get(key)!.items.push({ x, str: text.trim() });
    }
    for (const row of [...rows.values()].sort((a, b) => b.y - a.y)) {
      const text = row.items.sort((a, b) => a.x - b.x).map((i) => i.str).join(" ");
      const target = row.side ? side : main;
      const prev = target.at(-1);
      const gap = prev && prev.page === p ? prev.y - row.y : Infinity;
      target.push({ page: p, y: row.y, size: row.size, text, gap });
    }
  }
  return { side, main };
}

function splitSections(lines: Line[], headingSize: number): Section[] {
  const sections: Section[] = [{ heading: null, lines: [] }];
  for (const line of lines) {
    if (near(line.size, headingSize)) sections.push({ heading: line.text, lines: [] });
    else sections.at(-1)!.lines.push(line);
  }
  return sections;
}

// Sidebar items wrap with a small line gap; a new item starts after a bigger one.
function sideItems(lines: Line[]): string[] {
  const items: string[] = [];
  for (const line of lines) {
    const prev = items.at(-1);
    if (prev === undefined || line.gap >= 1.5 * line.size) items.push(line.text);
    else if (/[-/]$/.test(prev) && !/\s/.test(prev)) items[items.length - 1] = prev + line.text;
    else items[items.length - 1] = `${prev} ${line.text}`;
  }
  return items;
}

function parseHeader(lines: Line[]) {
  const name = lines.find((l) => near(l.size, SIZE.name))?.text ?? null;
  const rest = lines.filter((l) => !near(l.size, SIZE.name)).map((l) => l.text);
  if (rest.length < 2) return { name, headline: rest[0] ?? null, location: null };
  return { name, headline: rest.slice(0, -1).join(" "), location: rest.at(-1)! };
}

// "value (Label)" -> [value, label]
function splitLabel(item: string): [string, string | null] {
  const m = item.match(/^(.*?)\s*\(([^)]+)\)$/);
  return m ? [m[1], m[2]] : [item, null];
}

function parseContact(items: string[]) {
  const out = { email: null as string | null, linkedinUrl: null as string | null, otherContacts: [] as string[] };
  for (const item of items) {
    const [value] = splitLabel(item);
    if (!out.email && /^\S+@\S+\.\S+$/.test(value)) out.email = value;
    else if (!out.linkedinUrl && /linkedin\.com\/in\//.test(value)) {
      out.linkedinUrl = value.startsWith("http") ? value : `https://${value}`;
    } else out.otherContacts.push(item);
  }
  return out;
}

function parseLanguage(item: string): Language {
  const [name, proficiency] = splitLabel(item);
  return { name, proficiency };
}

// Company (12pt), optional total duration if grouped, then per role:
// title (11.5pt), dates, location (small gap), description (bigger gap).
function parseExperience(lines: Line[]): Role[] {
  const roles: (Omit<Role, "description" | "order"> & { description: string[] })[] = [];
  let company: string | null = null;
  let last: "company" | "groupDuration" | "title" | "dates" | "location" | "description" | null = null;
  for (const line of lines) {
    const role = roles.at(-1);
    if (near(line.size, SIZE.company)) {
      company = last === "company" ? `${company} ${line.text}` : line.text;
      last = "company";
    } else if (near(line.size, SIZE.title)) {
      if (last === "title" && role) { role.title += ` ${line.text}`; continue; }
      roles.push({ company, title: line.text, ...emptyDates(), location: null, description: [] });
      last = "title";
    } else if (!role || last === "company" || last === "groupDuration") {
      last = "groupDuration"; // e.g. "1 year 8 months" under a grouped company
    } else if (last === "title") {
      Object.assign(role, parseDates(line.text));
      last = "dates";
    } else if (last === "dates" && line.gap < 1.5 * line.size) {
      role.location = line.text;
      last = "location";
    } else {
      role.description.push(line.text);
      last = "description";
    }
  }
  return roles.map((r, order) => ({ ...r, order, description: r.description.join("\n") || null }));
}

// School (12pt), then "Degree, Field · (dates)", possibly wrapped.
function parseEducation(lines: Line[]): Study[] {
  const studies: { school: string; detail: string[] }[] = [];
  let last: "school" | "detail" | null = null;
  for (const line of lines) {
    if (near(line.size, SIZE.company)) {
      if (last === "school") studies.at(-1)!.school += ` ${line.text}`;
      else studies.push({ school: line.text, detail: [] });
      last = "school";
    } else if (studies.length) {
      studies.at(-1)!.detail.push(line.text);
      last = "detail";
    }
  }
  return studies.map(({ school, detail }, order) => {
    const text = detail.join(" ");
    const m = text.match(/^(.*?)\s*·\s*\((.*)\)$/);
    const before = m ? m[1] : text;
    const comma = before.indexOf(",");
    const degree = (comma < 0 ? before : before.slice(0, comma)).trim() || null;
    const field = comma < 0 ? null : before.slice(comma + 1).trim() || null;
    return { school, degree, field, ...(m ? parseDates(m[2]) : emptyDates()), order };
  });
}

const emptyDates = (): Dates => ({ dates: null, start: null, end: null, current: false });

// "April 2026 - Present (8 months)" -> { start: "2026-04", end: null, current: true }
function parseDates(text: string): Dates {
  const dates = text.replace(/\s*\([^)]*\)\s*$/, "").trim();
  const [from, to] = dates.split(/\s+-\s+/);
  const current = /^present$/i.test(to ?? "");
  return { dates, start: toIso(from), end: current || !to ? null : toIso(to), current };
}

function toIso(part: string | undefined): string | null {
  const m = part?.trim().match(/^(?:([A-Za-z]+)\s+)?(\d{4})$/);
  if (!m) return null;
  if (!m[1]) return m[2];
  const month = MONTHS.indexOf(m[1].toLowerCase()) + 1;
  return month ? `${m[2]}-${String(month).padStart(2, "0")}` : null;
}
