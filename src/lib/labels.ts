// Sprachliche Bezeichnungen für Gruppen und Richtungen (client- und serverseitig nutzbar)
import { partyById } from "@/config/parties";
import { AXES, type AxisKey } from "@/config/axes";
import { AGE_GROUPS, AREAS, GENDERS, INTEREST, QUADRANTS, STATES, VOTES, type Option } from "@/config/profile";
import type { FilterKey, Filters } from "./filters";

export const DIM_OPTIONS: Record<FilterKey, { label: string; options: Option[] }> = {
  last_vote: { label: "Gewählt", options: VOTES },
  quadrant: { label: "Selbstbild", options: QUADRANTS },
  age_group: { label: "Alter", options: AGE_GROUPS },
  state: { label: "Bundesland", options: STATES },
  area: { label: "Wohnort", options: AREAS },
  gender: { label: "Geschlecht", options: GENDERS },
  interest: { label: "Politik-Interesse", options: INTEREST },
};

const AGE: Record<string, string> = {
  u18: "Unter-18-Jährige",
  "18-24": "18- bis 24-Jährige",
  "25-34": "25- bis 34-Jährige",
  "35-49": "35- bis 49-Jährige",
  "50-64": "50- bis 64-Jährige",
  "65+": "Teilnehmende ab 65",
};
const AREA: Record<string, string> = {
  grossstadt: "Großstädter:innen",
  kleinstadt: "Kleinstädter:innen",
  land: "Teilnehmende vom Land",
};
const GENDER: Record<string, string> = { w: "Frauen", m: "Männer", d: "Diverse Teilnehmende" };
const INTEREST_ADJ: Record<string, string> = {
  "1": "ohne Interesse an Politik",
  "2": "mit wenig Interesse an Politik",
  "3": "mit mittlerem Interesse an Politik",
  "4": "mit starkem Interesse an Politik",
  "5": "mit sehr starkem Interesse an Politik",
};
const QUADRANT: Record<string, string> = {
  lp: "Links-Progressive",
  lk: "Links-Konservative",
  rp: "Rechts-Progressive",
  rk: "Rechts-Konservative",
};
const VOTE_OTHER: Record<string, string> = {
  andere: "Wählende anderer Parteien",
  nichtwahl: "Nichtwählende",
  nicht_berechtigt: "Nicht-Wahlberechtigte",
};

/** Satzfähige Bezeichnung einer Gruppe, z.B. "Grünen-Wählende" oder "Frauen" */
export function groupLabel(dim: FilterKey, value: string): string {
  switch (dim) {
    case "last_vote":
      return partyById(value)?.voters ?? VOTE_OTHER[value] ?? value;
    case "age_group":
      return AGE[value] ?? value;
    case "area":
      return AREA[value] ?? value;
    case "gender":
      return GENDER[value] ?? value;
    case "interest":
      return `Teilnehmende ${INTEREST_ADJ[value] ?? value}`;
    case "quadrant":
      return `${QUADRANT[value] ?? value} (Selbstbild)`;
    case "state":
      return value === "ausland" ? "Teilnehmende aus dem Ausland" : `Teilnehmende aus ${value}`;
  }
}

/** Kurzbeschreibung eines Filtersatzes, z.B. "Grünen-Wählende" oder "Alter: 18–24 · Bayern" */
export function filtersLabel(f: Filters): string {
  // Feste Reihenfolge (wie in der Filterleiste), unabhängig von der Klickreihenfolge
  const keys = (Object.keys(DIM_OPTIONS) as FilterKey[]).filter((k) => f[k]);
  if (keys.length === 0) return "Alle";
  if (keys.length === 1) return groupLabel(keys[0], f[keys[0]]!);
  return keys
    .map((k) => {
      const o = DIM_OPTIONS[k].options.find((x) => x.value === f[k]);
      return `${DIM_OPTIONS[k].label}: ${o?.label ?? f[k]}`;
    })
    .join(" · ");
}

/**
 * Richtung, in der eine Gruppe eine Partei im Vergleich sieht, inkl. Themen-Präfix
 * ("beim Klima wirtschaftsorientierter"). Liegen beide Werte auf derselben Seite und die
 * Gruppe näher an der Mitte → "weniger rechts" statt "weiter links".
 */
export function directionWord(axis: AxisKey, group: number, rest: number): string {
  const { side, comparative, phrase } = AXES[axis];
  const diff = group - rest;
  const sameSide = Math.sign(group) === Math.sign(rest) && rest !== 0;
  const word =
    sameSide && Math.abs(group) < Math.abs(rest) ? `weniger ${side[rest < 0 ? 0 : 1]}` : comparative[diff < 0 ? 0 : 1];
  return phrase ? `${phrase} ${word}` : word;
}

export const fmt1 = (v: number) => v.toLocaleString("de-DE", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
