import { PARTIES } from "./parties";

export type Option = { value: string; label: string };

export const AGE_GROUPS: Option[] = [
  { value: "u18", label: "unter 18" },
  { value: "18-24", label: "18–24" },
  { value: "25-34", label: "25–34" },
  { value: "35-49", label: "35–49" },
  { value: "50-64", label: "50–64" },
  { value: "65+", label: "65+" },
];

export const STATES: Option[] = [
  "Baden-Württemberg", "Bayern", "Berlin", "Brandenburg", "Bremen", "Hamburg", "Hessen",
  "Mecklenburg-Vorpommern", "Niedersachsen", "Nordrhein-Westfalen", "Rheinland-Pfalz",
  "Saarland", "Sachsen", "Sachsen-Anhalt", "Schleswig-Holstein", "Thüringen",
].map((s) => ({ value: s, label: s })).concat([{ value: "ausland", label: "Ausland" }]);

export const AREAS: Option[] = [
  { value: "grossstadt", label: "Großstadt" },
  { value: "kleinstadt", label: "Kleinstadt" },
  { value: "land", label: "Ländlich" },
];

export const GENDERS: Option[] = [
  { value: "w", label: "weiblich" },
  { value: "m", label: "männlich" },
  { value: "d", label: "divers" },
];

export const VOTES: Option[] = [
  ...PARTIES.map((p) => ({ value: p.id, label: p.short })),
  { value: "andere", label: "andere Partei" },
  { value: "nichtwahl", label: "nicht gewählt" },
  { value: "nicht_berechtigt", label: "nicht wahlberechtigt" },
];

export const INTEREST: Option[] = [
  { value: "1", label: "gar nicht" },
  { value: "2", label: "wenig" },
  { value: "3", label: "mittel" },
  { value: "4", label: "stark" },
  { value: "5", label: "sehr stark" },
];

export const QUADRANTS: Option[] = [
  { value: "lp", label: "links-progressiv" },
  { value: "lk", label: "links-konservativ" },
  { value: "rp", label: "rechts-progressiv" },
  { value: "rk", label: "rechts-konservativ" },
];

const values = (o: Option[]) => o.map((x) => x.value) as [string, ...string[]];
export const ENUMS = {
  age_group: values(AGE_GROUPS),
  state: values(STATES),
  area: values(AREAS),
  gender: values(GENDERS),
  last_vote: values(VOTES),
};
