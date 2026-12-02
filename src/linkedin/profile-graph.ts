import { transaction, type Statement } from "../../modules/relate-store";
import { ownerStatement } from "./own-graph";
import type { ListKey, Profile, ProfileExtras } from "./types";

// Company, School, Skill etc. are shared nodes (MERGE on nameKey) so profiles connect;
// Role and Study belong to one person, with ids like "<personId>:role:0" so per-person graphs merge.
const LISTS: { key: ListKey; label: string; rel: string }[] = [
  { key: "skills", label: "Skill", rel: "HAS_SKILL" },
  { key: "certifications", label: "Certification", rel: "HAS_CERTIFICATION" },
  { key: "honors", label: "Award", rel: "RECEIVED" },
  { key: "publications", label: "Publication", rel: "AUTHORED" },
  { key: "patents", label: "Patent", rel: "INVENTED" },
];

// "Neo4j", "neo4j" and " NEO4J " are one node; the first spelling saved stays as its name.
export function nameKey(name: string | null): string | null {
  return name === null ? null : name.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

const NO_EXTRAS: ProfileExtras = { interests: [], goals: [], ownSkills: [] };

// Interests and goals are shared nodes too, so two people with the same interest connect.
const EXTRAS: { key: keyof ProfileExtras; label: string; rel: string }[] = [
  { key: "interests", label: "Interest", rel: "INTERESTED_IN" },
  { key: "goals", label: "Target", rel: "HAS_TARGET" },
];

// Saves the profile into the phone's Relate store in one transaction. The phone holds one owner's graph
// (plus the people they met in meetings), so a save replaces any earlier owner (a Person with ownerUid)
// and drops shared nodes nobody links to anymore. Meeting participants stay.
export async function saveProfile(p: Profile, extras: ProfileExtras = NO_EXTRAS, ownerUid?: string): Promise<void> {
  const owner = ownerUid && p.id ? [ownerStatement(p.id, ownerUid)] : [];
  await transaction([
    ...otherPeopleStatements(p),
    ...profileStatements(p),
    ...extraStatements(p, extras),
    ...(p.id ? [ownSkillsStatement(p.id, extras.ownSkills)] : []),
    ...meetingInterestStatements(p),
    ...owner,
    unlinkedNodesStatement(),
  ]);
}

// A save under a new person id replaces the previous owner of this phone (a Person with ownerUid).
// Other people (meeting participants, who never have ownerUid here) stay.
function otherPeopleStatements(p: Profile): Statement[] {
  if (!p.id) return [];
  const { id } = p;
  return [
    {
      cypher: "MATCH (other:Person)-[:HELD|STUDIED]->(own) WHERE other.id <> $id AND other.ownerUid IS NOT NULL DETACH DELETE own",
      parameters: { id },
    },
    { cypher: "MATCH (other:Person) WHERE other.id <> $id AND other.ownerUid IS NOT NULL DETACH DELETE other", parameters: { id } },
  ];
}

// AppDevice is the phone's own id, not part of the profile, so it stays.
export function unlinkedNodesStatement(): Statement {
  return { cypher: "MATCH (n) WHERE NOT n:AppDevice AND NOT n:Person AND NOT (n)--() DELETE n" };
}

// A re-import replaces the profile, not the meetings: their ORGANISED/ATTENDED links are kept (see
// profileStatements), and the interests discussed in them are linked to the person again.
function meetingInterestStatements(p: Profile): Statement[] {
  if (!p.id) return [];
  return [
    {
      cypher: `MATCH (p:Person {id: $id})-[:ORGANISED|ATTENDED]->(:Meeting)-[:DISCUSSED]->(i:Interest)
               MERGE (p)-[:INTERESTED_IN]->(i)`,
      parameters: { id: p.id },
    },
  ];
}

// Marks the skills the person added themselves, so reading a new PDF keeps them.
export function ownSkillsStatement(personId: string, ownSkills: string[]): Statement {
  return {
    cypher: "MATCH (:Person {id: $id})-[r:HAS_SKILL]->(n:Skill) WHERE n.key IN $keys SET r.own = true",
    parameters: { id: personId, keys: ownSkills.map(nameKey) },
  };
}

function extraStatements(p: Profile, extras: ProfileExtras): Statement[] {
  if (!p.id) return [];
  const { id } = p;
  return EXTRAS.map(({ key, label, rel }) => ({
    cypher: `MATCH (p:Person {id: $id})
             UNWIND $items AS item
             MERGE (n:${label} {key: item.key}) ON CREATE SET n.name = item.name
             MERGE (p)-[:${rel}]->(n)`,
    parameters: { id, items: extras[key].map((name) => ({ name, key: nameKey(name) })) },
  }));
}

// The same Cypher as relate-test's saveProfile, as one list of statements.
export function profileStatements(p: Profile): Statement[] {
  if (!p.id) throw new Error("Profile has no LinkedIn URL or name to key it by");
  const { id } = p;
  return [
    {
      cypher: `MERGE (p:Person {id: $id})
               SET p.name = $name, p.headline = $headline, p.location = $location,
                   p.summary = $summary, p.email = $email, p.linkedinUrl = $linkedinUrl,
                   p.otherContacts = $otherContacts, p.pdfReadAt = $pdfReadAt`,
      parameters: {
        id, name: p.name, headline: p.headline, location: p.location, summary: p.summary,
        email: p.email, linkedinUrl: p.linkedinUrl, otherContacts: p.otherContacts, pdfReadAt: new Date().toISOString(),
      },
    },
    // A re-run replaces this person's profile; shared nodes and their meetings stay.
    { cypher: "MATCH (:Person {id: $id})-[:HELD|STUDIED]->(x) DETACH DELETE x", parameters: { id } },
    {
      cypher: "MATCH (:Person {id: $id})-[r]->() WHERE NOT type(r) IN ['ORGANISED', 'ATTENDED', 'MET'] DELETE r",
      parameters: { id },
    },
    // WORKED_AT is a shortcut derived from the roles: one per company, with the overall period below.
    {
      cypher: `MATCH (p:Person {id: $id})
               UNWIND $roles AS r
               MERGE (c:Company {key: r.companyKey}) ON CREATE SET c.name = r.company
               MERGE (p)-[:WORKED_AT]->(c)
               CREATE (p)-[:HELD]->(x:Role {
                 id: r.id, title: r.title, dates: r.dates, start: r.start, end: r.end, current: r.current,
                 location: r.location, description: r.description, order: r.order
               })-[:AT]->(c)`,
      parameters: { id, roles: p.roles.map((r) => ({ ...r, id: `${id}:role:${r.order}`, companyKey: nameKey(r.company) })) },
    },
    // Overall period at each company; end stays empty if any role there is current or has no end.
    {
      cypher: `MATCH (p:Person {id: $id})-[:HELD]->(r:Role)-[:AT]->(c:Company), (p)-[w:WORKED_AT]->(c)
               WITH w, min(r.start) AS start, max(r.end) AS lastEnd, count(r) AS roles, count(r.end) AS ended,
                    any(x IN collect(r.current) WHERE x) AS current
               SET w.start = start, w.end = CASE WHEN ended = roles THEN lastEnd END, w.current = current`,
      parameters: { id },
    },
    // NEXT chains this person's roles by start date (PDF order breaks ties); undated roles stay out.
    {
      cypher: `MATCH (:Person {id: $id})-[:HELD]->(r:Role) WHERE r.start IS NOT NULL
               WITH r ORDER BY r.start, r.order DESC
               WITH collect(r) AS rs
               UNWIND range(0, size(rs) - 2) AS i
               WITH rs[i] AS a, rs[i + 1] AS b
               CREATE (a)-[:NEXT]->(b)`,
      parameters: { id },
    },
    // STUDIED_AT is the same kind of shortcut: one per school, degree and dates stay on Study.
    {
      cypher: `MATCH (p:Person {id: $id})
               UNWIND $studies AS s
               MERGE (sc:School {key: s.schoolKey}) ON CREATE SET sc.name = s.school
               MERGE (p)-[:STUDIED_AT]->(sc)
               CREATE (p)-[:STUDIED]->(x:Study {
                 id: s.id, degree: s.degree, field: s.field, dates: s.dates, start: s.start, end: s.end,
                 current: s.current, order: s.order
               })-[:AT]->(sc)`,
      parameters: { id, studies: p.studies.map((s) => ({ ...s, id: `${id}:study:${s.order}`, schoolKey: nameKey(s.school) })) },
    },
    ...LISTS.map(({ key, label, rel }) => ({
      cypher: `MATCH (p:Person {id: $id})
               UNWIND $items AS item
               MERGE (n:${label} {key: item.key}) ON CREATE SET n.name = item.name
               MERGE (p)-[:${rel}]->(n)`,
      parameters: { id, items: p[key].map((name) => ({ name, key: nameKey(name) })) },
    })),
    {
      cypher: `MATCH (p:Person {id: $id})
               UNWIND $languages AS l
               MERGE (n:Language {key: l.key}) ON CREATE SET n.name = l.name
               MERGE (p)-[s:SPEAKS]->(n) SET s.proficiency = l.proficiency`,
      parameters: { id, languages: p.languages.map((l) => ({ ...l, key: nameKey(l.name) })) },
    },
  ];
}
