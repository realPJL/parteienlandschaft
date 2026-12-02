// Gemeinsame Statistik-Bausteine für Auffälligkeiten und Eigen-/Fremdbild
import { ALL_AXES, type AxisKey } from "@/config/axes";
import type { AxisDiff } from "./filters";

/** Anzahl, Summe, Quadratsumme je Achse (Zusatzachsen können NULL sein → eigene Anzahl) */
export type Sums = Record<AxisKey, { n: number; s: number; s2: number }>;
export type Row = Record<string, number | string | null>;

/** SQL-Spalten für Sums (Tabelle ratings mit Alias r) */
export const SUM_COLS = ALL_AXES.map(
  (a) => `COUNT(r.${a}) AS ${a}_n, SUM(r.${a}) AS ${a}_s, SUM(r.${a}*r.${a}) AS ${a}_s2`
).join(", ");

export function toSums(row: Row | undefined): Sums {
  const out = {} as Sums;
  for (const a of ALL_AXES) {
    out[a] = { n: Number(row?.[`${a}_n`] ?? 0), s: Number(row?.[`${a}_s`] ?? 0), s2: Number(row?.[`${a}_s2`] ?? 0) };
  }
  return out;
}

/** Zweiseitiger p-Wert der Standardnormalverteilung (erfc nach Abramowitz & Stegun 7.1.26) */
export function pTwoSided(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return poly * Math.exp(-x * x);
}

/** Welch-Test-Statistik (Normalapproximation); null, wenn eine Seite weniger als minN Werte hat */
export function welch(axis: AxisKey, a: Sums[AxisKey], b: Sums[AxisKey], minN: number): AxisDiff | null {
  if (a.n < minN || b.n < minN || a.n < 2 || b.n < 2) return null;
  const ma = a.s / a.n;
  const mb = b.s / b.n;
  const va = Math.max(0, (a.s2 - a.n * ma * ma) / (a.n - 1));
  const vb = Math.max(0, (b.s2 - b.n * mb * mb) / (b.n - 1));
  const se = Math.sqrt(va / a.n + vb / b.n);
  if (!(se > 0)) return null;
  return { axis, group: ma, rest: mb, diff: ma - mb, z: (ma - mb) / se, nGroup: a.n, nRest: b.n };
}
