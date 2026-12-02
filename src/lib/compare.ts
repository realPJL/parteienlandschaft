import { ALL_AXES, AXES, type AxisKey } from "@/config/axes";
import { partyById } from "@/config/parties";
import type { Mine, PartyResult, ResultsResponse } from "./filters";

/** Ab so vielen Antworten ist ein Vergleich mit der Crowd sinnvoll (eigene Antwort ist mitgezählt) */
export const MIN_COMPARE_N = 5;
/** Halbe Diagonale des Kompasses – ab diesem mittleren Abstand gibt es 0 % Übereinstimmung */
export const MAX_DIST = Math.hypot(10, 10);
/** Ab dieser Abweichung (Punkte) wird eine Richtung genannt */
export const DESCRIBE_THRESHOLD = 1;
/** Ab dieser mittleren Abweichung gilt eine Tendenz als systematisch */
export const TENDENCY_THRESHOLD = 1.5;

type AxisValues = Partial<Record<AxisKey, number>>;

export type PartyDiff = { party: string; short: string; d: AxisValues; dist: number };

export type Comparison = {
  diffs: PartyDiff[]; // sortiert: größte Abweichung zuerst
  avgDist: number;
  match: number; // 0–100
  meanD: AxisValues;
  axesUsed: AxisKey[];
  closestToSelf: { party: string; short: string; dist: number } | null;
};

/** Crowd-Mittelwert einer Partei auf einer Achse (null, wenn zu wenige Antworten) */
function crowdMean(r: PartyResult, axis: AxisKey): number | null {
  if (axis === "econ" || axis === "social") return r.n >= MIN_COMPARE_N ? r[axis] : null;
  const s = r.extra[axis];
  return s && s.n >= MIN_COMPARE_N ? s.mean : null;
}

/**
 * Abstand über beliebig viele Achsen, normiert auf die 2D-Skala:
 * √(Mittel der quadrierten Abweichungen) · √2 – bei zwei Achsen identisch mit dem Kompass-Abstand.
 */
function distance(d: AxisValues): number {
  const v = Object.values(d) as number[];
  if (!v.length) return 0;
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length) * Math.SQRT2;
}

export function compare(mine: Mine, data: ResultsResponse): Comparison | null {
  const diffs: PartyDiff[] = [];
  const used = new Set<AxisKey>();
  for (const r of mine.ratings) {
    const avg = data.parties.find((p) => p.party === r.party);
    if (!avg) continue;
    const d: AxisValues = {};
    for (const axis of ALL_AXES) {
      const own = r[axis];
      const crowd = crowdMean(avg, axis);
      if (own == null || crowd == null) continue;
      d[axis] = own - crowd;
      used.add(axis);
    }
    if (!Object.keys(d).length) continue;
    diffs.push({ party: r.party, short: partyById(r.party)?.short ?? r.party, d, dist: distance(d) });
  }
  if (diffs.length === 0) return null;
  diffs.sort((a, b) => b.dist - a.dist);

  const avgDist = diffs.reduce((s, x) => s + x.dist, 0) / diffs.length;
  const meanD: AxisValues = {};
  for (const axis of used) {
    const vals = diffs.map((x) => x.d[axis]).filter((v): v is number => v != null);
    meanD[axis] = vals.reduce((s, v) => s + v, 0) / vals.length;
  }

  let closestToSelf: Comparison["closestToSelf"] = null;
  if (mine.self) {
    for (const p of data.parties) {
      const d: AxisValues = {};
      for (const axis of ALL_AXES) {
        const own = mine.self[axis];
        const crowd = crowdMean(p, axis);
        if (own != null && crowd != null) d[axis] = crowd - own;
      }
      if (!Object.keys(d).length) continue;
      const dist = distance(d);
      if (!closestToSelf || dist < closestToSelf.dist) {
        closestToSelf = { party: p.party, short: partyById(p.party)?.short ?? p.party, dist };
      }
    }
  }

  return {
    diffs,
    avgDist,
    match: Math.max(0, Math.round(100 * (1 - avgDist / MAX_DIST))),
    meanD,
    axesUsed: ALL_AXES.filter((a) => used.has(a)),
    closestToSelf,
  };
}

/** "weiter links und beim Klima wirtschaftsorientierter" – die (max. 2) stärksten Abweichungen in Worten */
export function describe(d: AxisValues, threshold = DESCRIBE_THRESHOLD): string {
  return (Object.entries(d) as [AxisKey, number][])
    .filter(([, v]) => Math.abs(v) >= threshold)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 2)
    .map(([axis, v]) => {
      const { phrase, comparative } = AXES[axis];
      const word = comparative[v < 0 ? 0 : 1];
      return phrase ? `${phrase} ${word}` : word;
    })
    .join(" und ");
}

export const verdict = (match: number) =>
  match >= 85
    ? "Du tickst wie die Crowd."
    : match >= 70
      ? "Ziemlich nah an der Crowd."
      : match >= 50
        ? "Du hast eine eigene Sicht auf die Dinge."
        : "Du siehst die Parteienlandschaft ganz anders als alle anderen.";
