// Von Client und Server genutzt – keine Server-Imports hier!
import type { AxisKey, ExtraAxis } from "@/config/axes";

export const MINE_KEY = "pl_mine";

export const FILTER_KEYS = ["age_group", "state", "area", "gender", "last_vote", "interest", "quadrant"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type Filters = Partial<Record<FilterKey, string>>;

/** Mittelwert, Standardabweichung und Anzahl auf einer (eindimensionalen) Achse */
export type AxisStat = { mean: number; sd: number; n: number };
/** Zusatzachsen; null = (bei aktivem Filter) zu wenige Antworten oder keine */
export type ExtraStats = Record<ExtraAxis, AxisStat | null>;

export type PartyResult = {
  party: string;
  n: number;
  hidden: boolean; // zu wenige Antworten bei aktivem Filter
  econ: number | null;
  social: number | null;
  sdEcon: number | null;
  sdSocial: number | null;
  points: [number, number][];
  extra: ExtraStats;
};

/** Ob Beispieldaten gezeigt werden (solange es weniger als `until` echte Teilnahmen gibt) */
export type DataMode = { demo: boolean; realTotal: number; until: number };

export type ResultsResponse = {
  total: number; // passende Abgaben
  filtered: boolean;
  minN: number;
  parties: PartyResult[];
  self: { n: number; econ: number | null; social: number | null; points: [number, number][]; extra: ExtraStats };
  /** wie viele (passende) Teilnehmende die Zusatzfragen beantwortet haben */
  extended: number;
  mode?: DataMode;
};

/** Eigene Antworten, die nach dem Absenden im localStorage liegen */
export type MineRating = { party: string; econ: number; social: number } & Partial<Record<ExtraAxis, number | null>>;
export type Mine = {
  ratings: MineRating[];
  self: ({ econ: number; social: number } & Partial<Record<ExtraAxis, number | null>>) | null;
  at?: number;
};

/** Liest Filter aus URL-Parametern, optional mit Präfix (z.B. "a_" für Gruppe A) */
export function filtersFromParams(params: URLSearchParams, prefix = ""): Filters {
  const f: Filters = {};
  for (const k of FILTER_KEYS) {
    const v = params.get(prefix + k);
    if (v) f[k] = v;
  }
  return f;
}

export function filtersToParams(f: Filters, prefix = "", into = new URLSearchParams()): URLSearchParams {
  for (const k of FILTER_KEYS) if (f[k]) into.set(prefix + k, f[k]!);
  return into;
}

export const filtersQuery = (f: Filters) => filtersToParams(f).toString();

export type AxisDiff = {
  axis: AxisKey;
  group: number;
  rest: number;
  diff: number;
  z: number;
  nGroup: number;
  nRest: number;
};

/** Eine Gruppe sieht eine Partei signifikant anders als alle anderen Teilnehmenden */
export type Insight = {
  dim: FilterKey;
  value: string;
  party: string;
  /** nur die Achsen, auf denen der Unterschied auffällig ist (sortiert nach Stärke) */
  axes: AxisDiff[];
  /** die Gruppe sind Wählende genau dieser Partei */
  own: boolean;
};

export type InsightsResponse = {
  insights: Insight[];
  tests: number; // Anzahl durchgeführter Vergleiche (für die Bonferroni-Korrektur)
  minN: number;
  minDiff: number;
  alpha: number;
  mode?: DataMode;
};

export type SelfImageAxis = AxisDiff & { significant: boolean };
export type Mean = { mean: number; n: number };

/** Eigenbild (Wählende der Partei) vs. Fremdbild (alle anderen) einer Partei */
export type SelfImageParty = {
  party: string;
  /** Wählende dieser Partei, die sie eingeordnet haben */
  nOwn: number;
  own: Partial<Record<AxisKey, Mean>>;
  rest: Partial<Record<AxisKey, Mean>>;
  /** Wo sich die Wählenden selbst verorten (Wirtschaft/Gesellschaft) */
  voters: { econ: number; social: number; n: number } | null;
  /** alle geprüften Achsen, sortiert nach Größe des Unterschieds */
  axes: SelfImageAxis[];
  /** Abstand von Eigen- und Fremdbild zur Selbstverortung der Wählenden (Kompass) */
  toVoters: { own: number; rest: number } | null;
};

export type SelfImageResponse = {
  parties: SelfImageParty[];
  tests: number;
  alpha: number;
  minN: number;
  testMinN: number;
  minDiff: number;
};
