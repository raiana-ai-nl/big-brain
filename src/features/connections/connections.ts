import { OWN_PERSON, readOwnGraph } from "@/linkedin/own-graph";

import type { Row } from "../../../modules/relate-store";

// Someone you swapped graphs with: what their phone sent yours, read from the graph on this phone.
export type Connection = {
  id: string;
  name: string | null;
  headline: string | null;
  summary: string | null;
  location: string | null;
  email: string | null;
  linkedinUrl: string | null;
  metAt: string | null;
  interests: string[];
  skills: string[];
};

const PEOPLE_MET = `${OWN_PERSON} MATCH (p)-[r:MET]->(q:Person)
  OPTIONAL MATCH (q)-[:INTERESTED_IN]->(i:Interest)
  WITH q, r, collect(DISTINCT i.name) AS interests
  OPTIONAL MATCH (q)-[:HAS_SKILL]->(s:Skill)
  RETURN q.id AS id, q.name AS name, q.headline AS headline, q.summary AS summary, q.location AS location,
         q.email AS email, q.linkedinUrl AS linkedinUrl, r.since AS metAt, interests, collect(DISTINCT s.name) AS skills`;

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

// A LinkedIn bio as read from the PDF keeps the PDF's line wrapping. Joins those lines back into paragraphs, keeping
// real paragraph breaks (an empty line) and adding the space the wrap swallowed after a full stop ("GraphRAGs.In").
function paragraphs(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  return raw
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").replace(/([.!?])(?=[A-Z])/g, "$1 ").trim())
    .filter(Boolean)
    .join("\n\n");
}
const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v !== "") : []);

function toConnection(row: Row): Connection | null {
  const id = text(row.id);
  if (!id) return null;
  return {
    id,
    name: text(row.name),
    headline: text(row.headline),
    summary: paragraphs(row.summary),
    location: text(row.location),
    email: text(row.email),
    linkedinUrl: text(row.linkedinUrl),
    metAt: text(row.metAt),
    interests: list(row.interests),
    skills: list(row.skills),
  };
}

// Everyone this phone's person met by scanning codes, newest first.
export async function loadConnections(): Promise<Connection[]> {
  const [rows] = await readOwnGraph([{ cypher: PEOPLE_MET }]);
  return (rows ?? [])
    .map(toConnection)
    .filter((c): c is Connection => c !== null)
    .sort((a, b) => (b.metAt ?? "").localeCompare(a.metAt ?? ""));
}

export const firstName = (connection: Pick<Connection, "name">) => connection.name?.split(/\s+/)[0] ?? "them";

export const initialsOf = (name: string | null) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

// A LinkedIn link as typed in the PDF ("linkedin.com/in/..."), made openable.
export const linkedinHref = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
