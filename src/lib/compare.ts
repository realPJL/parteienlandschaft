import { partyById } from "@/config/parties";
import type { Mine, ResultsResponse } from "./filters";

/** Ab so vielen Antworten ist ein Vergleich mit der Crowd sinnvoll (eigene Antwort ist mitgezählt) */
export const MIN_COMPARE_N = 5;
/** Halbe Diagonale des Kompasses – ab diesem mittleren Abstand gibt es 0 % Übereinstimmung */
const MAX_DIST = Math.hypot(10, 10);

export type PartyDiff = { party: string; short: string; dx: number; dy: number; dist: number };

export type Comparison = {
  diffs: PartyDiff[]; // sortiert: größte Abweichung zuerst
  avgDist: number;
  match: number; // 0–100
  meanDx: number;
  meanDy: number;
  closestToSelf: { party: string; short: string; dist: number } | null;
};

export function compare(mine: Mine, data: ResultsResponse): Comparison | null {
  const diffs: PartyDiff[] = [];
  for (const r of mine.ratings) {
    const avg = data.parties.find((p) => p.party === r.party);
    if (!avg || avg.econ == null || avg.social == null || avg.n < MIN_COMPARE_N) continue;
    const dx = r.econ - avg.econ;
    const dy = r.social - avg.social;
    diffs.push({ party: r.party, short: partyById(r.party)?.short ?? r.party, dx, dy, dist: Math.hypot(dx, dy) });
  }
  if (diffs.length === 0) return null;
  diffs.sort((a, b) => b.dist - a.dist);

  const avgDist = diffs.reduce((s, d) => s + d.dist, 0) / diffs.length;
  const meanDx = diffs.reduce((s, d) => s + d.dx, 0) / diffs.length;
  const meanDy = diffs.reduce((s, d) => s + d.dy, 0) / diffs.length;

  let closestToSelf: Comparison["closestToSelf"] = null;
  if (mine.self) {
    for (const p of data.parties) {
      if (p.econ == null || p.social == null || p.n < MIN_COMPARE_N) continue;
      const dist = Math.hypot(p.econ - mine.self.econ, p.social - mine.self.social);
      if (!closestToSelf || dist < closestToSelf.dist) {
        closestToSelf = { party: p.party, short: partyById(p.party)?.short ?? p.party, dist };
      }
    }
  }

  return {
    diffs,
    avgDist,
    match: Math.max(0, Math.round(100 * (1 - avgDist / MAX_DIST))),
    meanDx,
    meanDy,
    closestToSelf,
  };
}

/** "weiter links und konservativer" – beschreibt eine Abweichung in Worten */
export function describe(dx: number, dy: number, threshold = 1): string {
  const parts: string[] = [];
  if (Math.abs(dx) >= threshold) parts.push(dx < 0 ? "weiter links" : "weiter rechts");
  if (Math.abs(dy) >= threshold) parts.push(dy < 0 ? "progressiver" : "konservativer");
  return parts.join(" und ");
}

export const verdict = (match: number) =>
  match >= 85
    ? "Du tickst wie die Crowd."
    : match >= 70
      ? "Ziemlich nah an der Crowd."
      : match >= 50
        ? "Du hast eine eigene Sicht auf die Dinge."
        : "Du siehst die Parteienlandschaft ganz anders als alle anderen.";
