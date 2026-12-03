import { OWN_PERSON, readOwnGraph } from "@/linkedin/own-graph";

import type { Row } from "../../../modules/relate-store";

export type NodeKind = "person" | "company" | "school" | "skill" | "certification" | "award" | "publication" | "language" | "interest" | "target";

// One dot on the dashboard: `lines` is what the card shows when it is tapped.
export type DashboardNode = { id: string; kind: NodeKind; title: string; lines: string[] };
export type DashboardGraph = { personId: string; nodes: DashboardNode[] };

const SIMPLE_LISTS: { kind: NodeKind; label: string; rel: string }[] = [
  { kind: "skill", label: "Skill", rel: "HAS_SKILL" },
  { kind: "certification", label: "Certification", rel: "HAS_CERTIFICATION" },
  { kind: "award", label: "Award", rel: "RECEIVED" },
  { kind: "publication", label: "Publication", rel: "AUTHORED" },
  { kind: "interest", label: "Interest", rel: "INTERESTED_IN" },
  { kind: "target", label: "Target", rel: "HAS_TARGET" },
];

const text = (value: unknown): string | null => (typeof value === "string" && value ? value : null);
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v !== "") : []);
const period = (row: Row): string | null => {
  const start = text(row.start);
  const end = row.current === true ? "now" : text(row.end);
  return start || end ? `${start ?? "?"} → ${end ?? "?"}` : null;
};

// The profile graph of this phone's own person: the person first, then everything they link to directly.
// Roles and studies are folded into their company or school. Null when no graph was created yet.
export async function loadDashboardGraph(): Promise<DashboardGraph | null> {
  const [people, companies, schools, languages, ...lists] = await readOwnGraph([
    { cypher: `${OWN_PERSON} RETURN p.id AS id, p.name AS name, p.headline AS headline, p.location AS location` },
    {
      cypher: `${OWN_PERSON} MATCH (p)-[w:WORKED_AT]->(c:Company)
               OPTIONAL MATCH (p)-[:HELD]->(r:Role)-[:AT]->(c)
               WITH c, w, r ORDER BY r.order
               RETURN c.key AS key, c.name AS name, w.start AS start, w.end AS end, w.current AS current, collect(r.title) AS titles
               ORDER BY name`,
    },
    {
      cypher: `${OWN_PERSON} MATCH (p)-[:STUDIED_AT]->(s:School)
               OPTIONAL MATCH (p)-[:STUDIED]->(st:Study)-[:AT]->(s)
               WITH s, st ORDER BY st.order
               RETURN s.key AS key, s.name AS name, collect(st.degree) AS degrees, collect(st.field) AS fields
               ORDER BY name`,
    },
    { cypher: `${OWN_PERSON} MATCH (p)-[s:SPEAKS]->(n:Language) RETURN n.key AS key, n.name AS name, s.proficiency AS proficiency ORDER BY name` },
    ...SIMPLE_LISTS.map(({ label, rel }) => ({
      cypher: `${OWN_PERSON} MATCH (p)-[:${rel}]->(n:${label}) RETURN n.key AS key, n.name AS name ORDER BY name`,
    })),
  ]);

  const person = people[0];
  const personId = text(person?.id);
  if (!person || !personId) return null;

  const nodes: DashboardNode[] = [
    {
      id: personId,
      kind: "person",
      title: text(person.name) ?? personId,
      lines: [text(person.headline), text(person.location)].filter((l): l is string => l !== null),
    },
    ...companies.map((c): DashboardNode => ({
      id: `company:${c.key}`,
      kind: "company",
      title: text(c.name) ?? "Company",
      lines: [period(c), ...texts(c.titles)].filter((l): l is string => l !== null),
    })),
    ...schools.map((s): DashboardNode => ({
      id: `school:${s.key}`,
      kind: "school",
      title: text(s.name) ?? "School",
      lines: [...texts(s.degrees), ...texts(s.fields)],
    })),
    ...lists.flatMap((rows, i) =>
      rows.map((n): DashboardNode => ({
        id: `${SIMPLE_LISTS[i].kind}:${n.key}`,
        kind: SIMPLE_LISTS[i].kind,
        title: text(n.name) ?? SIMPLE_LISTS[i].label,
        lines: [],
      })),
    ),
    ...languages.map((l): DashboardNode => ({
      id: `language:${l.key}`,
      kind: "language",
      title: text(l.name) ?? "Language",
      lines: [text(l.proficiency)].filter((p): p is string => p !== null),
    })),
  ];
  return { personId, nodes };
}
