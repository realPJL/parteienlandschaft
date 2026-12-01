// Von Client und Server genutzt – keine Server-Imports hier!

export const MINE_KEY = "pl_mine";

export const FILTER_KEYS = ["age_group", "state", "area", "gender", "last_vote", "interest", "quadrant"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type Filters = Partial<Record<FilterKey, string>>;

export type PartyResult = {
  party: string;
  n: number;
  hidden: boolean; // zu wenige Antworten bei aktivem Filter
  econ: number | null;
  social: number | null;
  sdEcon: number | null;
  sdSocial: number | null;
  points: [number, number][];
};

export type ResultsResponse = {
  total: number; // passende Abgaben
  filtered: boolean;
  minN: number;
  parties: PartyResult[];
  self: { n: number; econ: number | null; social: number | null; points: [number, number][] };
};

/** Eigene Antworten, die nach dem Absenden im localStorage liegen */
export type Mine = {
  ratings: { party: string; econ: number; social: number }[];
  self: { econ: number; social: number } | null;
  at?: number;
};
