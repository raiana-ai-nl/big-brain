import { transaction, type Row } from "../../modules/relate-store";
import { OWN_PERSON, readOwnGraph } from "./own-graph";
import { nameKey, ownSkillsStatement, unlinkedNodesStatement } from "./profile-graph";
import type { Profile, ProfileExtras } from "./types";

// The three lists people change themselves. Work, education and languages only change with a new PDF.
export type EditableList = "skills" | "interests" | "goals";

export type WorkFact = { title: string; company: string | null; dates: string | null; current: boolean };
export type StudyFact = { school: string; degree: string | null; field: string | null };

export type MyProfile = {
  personId: string;
  name: string | null;
  headline: string | null;
  pdfReadAt: string | null;
  roles: WorkFact[];
  studies: StudyFact[];
  languages: string[];
  skills: string[];
  ownSkills: string[];
  interests: string[];
  goals: string[];
};

const LISTS: Record<EditableList, { label: string; rel: string }> = {
  skills: { label: "Skill", rel: "HAS_SKILL" },
  interests: { label: "Interest", rel: "INTERESTED_IN" },
  goals: { label: "Target", rel: "HAS_TARGET" },
};

const text = (value: unknown): string | null => (typeof value === "string" && value ? value : null);
const names = (rows: Row[]): string[] => rows.map((row) => text(row.name)).filter((name): name is string => name !== null);

// This phone's own profile as the Me tab shows it, or null before onboarding saved one.
export async function loadMyProfile(): Promise<MyProfile | null> {
  const [people, roles, studies, languages, skills, interests, goals] = await readOwnGraph([
    { cypher: `${OWN_PERSON} RETURN p.id AS id, p.name AS name, p.headline AS headline, p.pdfReadAt AS pdfReadAt` },
    {
      cypher: `${OWN_PERSON} MATCH (p)-[:HELD]->(r:Role) OPTIONAL MATCH (r)-[:AT]->(c:Company)
               RETURN r.title AS title, c.name AS company, r.dates AS dates, r.current AS current ORDER BY r.order`,
    },
    {
      cypher: `${OWN_PERSON} MATCH (p)-[:STUDIED]->(s:Study)-[:AT]->(sc:School)
               RETURN sc.name AS school, s.degree AS degree, s.field AS field ORDER BY s.order`,
    },
    { cypher: `${OWN_PERSON} MATCH (p)-[:SPEAKS]->(n:Language) RETURN n.name AS name ORDER BY name` },
    { cypher: `${OWN_PERSON} MATCH (p)-[r:HAS_SKILL]->(n:Skill) RETURN n.name AS name, r.own AS own ORDER BY name` },
    { cypher: `${OWN_PERSON} MATCH (p)-[:INTERESTED_IN]->(n:Interest) RETURN n.name AS name ORDER BY name` },
    { cypher: `${OWN_PERSON} MATCH (p)-[:HAS_TARGET]->(n:Target) RETURN n.name AS name ORDER BY name` },
  ]);
  const person = people[0];
  const personId = text(person?.id);
  if (!person || !personId) return null;
  return {
    personId,
    name: text(person.name),
    headline: text(person.headline),
    pdfReadAt: text(person.pdfReadAt),
    roles: roles.map((r) => ({ title: text(r.title) ?? "", company: text(r.company), dates: text(r.dates), current: r.current === true })),
    studies: studies.map((s) => ({ school: text(s.school) ?? "", degree: text(s.degree), field: text(s.field) })),
    languages: names(languages),
    skills: names(skills),
    ownSkills: names(skills.filter((row) => row.own === true)),
    interests: names(interests),
    goals: names(goals),
  };
}

// Replaces one list on the person's graph and drops the nodes nobody links to anymore.
// For skills, `ownSkills` are the ones the person added themselves.
export async function saveMyList(personId: string, list: EditableList, items: string[], ownSkills: string[] = []): Promise<void> {
  const { label, rel } = LISTS[list];
  await transaction([
    { cypher: `MATCH (:Person {id: $id})-[r:${rel}]->(:${label}) DELETE r`, parameters: { id: personId } },
    {
      cypher: `MATCH (p:Person {id: $id})
               UNWIND $items AS item
               MERGE (n:${label} {key: item.key}) ON CREATE SET n.name = item.name
               MERGE (p)-[:${rel}]->(n)`,
      parameters: { id: personId, items: items.map((name) => ({ name, key: nameKey(name) })) },
    },
    ...(list === "skills" ? [ownSkillsStatement(personId, ownSkills)] : []),
    unlinkedNodesStatement(),
  ]);
}

// A new LinkedIn PDF replaces work, education and languages, and keeps what the person chose themselves:
// their interests, what they are looking for and the skills they added. It stays the same person (same id),
// so their meetings and matches stay linked to them.
export function keepOwnChoices(read: Profile, current: MyProfile): { profile: Profile; extras: ProfileExtras } {
  const readKeys = new Set(read.skills.map(nameKey));
  const extraSkills = current.ownSkills.filter((skill) => !readKeys.has(nameKey(skill)));
  return {
    profile: { ...read, id: current.personId, skills: [...read.skills, ...extraSkills] },
    extras: { interests: current.interests, goals: current.goals, ownSkills: current.ownSkills },
  };
}
