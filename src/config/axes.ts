export const AXIS_MIN = -10;
export const AXIS_MAX = 10;

export const AXES = {
  econ: {
    label: "Wirtschaft",
    question: "Wirtschaftlich eher links oder rechts?",
    min: "links",
    minHint: "Umverteilung, starker Staat",
    max: "rechts",
    maxHint: "freier Markt, wenig Staat",
  },
  social: {
    label: "Gesellschaft",
    question: "Gesellschaftlich eher progressiv oder konservativ?",
    min: "progressiv",
    minHint: "liberal, offen, Wandel",
    max: "konservativ",
    maxHint: "Tradition, Ordnung, Autorität",
  },
} as const;
