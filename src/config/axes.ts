export const AXIS_MIN = -10;
export const AXIS_MAX = 10;

export type Axis = {
  label: string;
  question: string;
  min: string;
  minHint: string;
  max: string;
  maxHint: string;
  /** für Sätze wie "… sehen die SPD beim Klima wirtschaftsorientierter" ("" = ohne Präfix) */
  phrase: string;
  /** Adjektive für die beiden Seiten ("links" / "rechts") */
  side: [string, string];
  /** Komparative ("weiter links" / "weiter rechts") */
  comparative: [string, string];
};

export const AXES = {
  econ: {
    label: "Wirtschaft",
    question: "Wirtschaftlich eher links oder rechts?",
    min: "links",
    minHint: "Umverteilung, starker Staat",
    max: "rechts",
    maxHint: "freier Markt, wenig Staat",
    phrase: "",
    side: ["links", "rechts"],
    comparative: ["weiter links", "weiter rechts"],
  },
  social: {
    label: "Gesellschaft",
    question: "Gesellschaftlich eher progressiv oder konservativ?",
    min: "progressiv",
    minHint: "liberal, offen, Wandel",
    max: "konservativ",
    maxHint: "Tradition, Ordnung, Autorität",
    phrase: "",
    side: ["progressiv", "konservativ"],
    comparative: ["progressiver", "konservativer"],
  },
  climate: {
    label: "Klima",
    question: "Klimaschutz oder Wirtschaft – was hat Vorrang?",
    min: "Klimaschutz",
    minHint: "auch wenn es Wachstum kostet",
    max: "Wirtschaft",
    maxHint: "Wachstum und Jobs zuerst",
    phrase: "beim Klima",
    side: ["klimaschutzorientiert", "wirtschaftsorientiert"],
    comparative: ["klimaschutzorientierter", "wirtschaftsorientierter"],
  },
  europe: {
    label: "Europa",
    question: "Mehr Europa oder mehr Nationalstaat?",
    min: "mehr EU",
    minHint: "mehr Kompetenzen für Brüssel",
    max: "mehr Nationalstaat",
    maxHint: "Kompetenzen zurück nach Berlin",
    phrase: "bei Europa",
    side: ["EU-freundlich", "national"],
    comparative: ["EU-freundlicher", "nationaler"],
  },
  migration: {
    label: "Migration",
    question: "Migrationspolitik eher offen oder restriktiv?",
    min: "offen",
    minHint: "mehr Zuwanderung, leichtere Einbürgerung",
    max: "restriktiv",
    maxHint: "Begrenzung, strengere Regeln",
    phrase: "bei Migration",
    side: ["offen", "restriktiv"],
    comparative: ["offener", "restriktiver"],
  },
} as const satisfies Record<string, Axis>;

export type AxisKey = keyof typeof AXES;
/** Pflichtachsen = 2D-Kompass */
export const CORE_AXES = ["econ", "social"] as const satisfies readonly AxisKey[];
/** Optionale Zusatzachsen ("Ergebnis verschärfen") */
export const EXTRA_AXES = ["climate", "europe", "migration"] as const satisfies readonly AxisKey[];
export type ExtraAxis = (typeof EXTRA_AXES)[number];
export const ALL_AXES: AxisKey[] = [...CORE_AXES, ...EXTRA_AXES];
