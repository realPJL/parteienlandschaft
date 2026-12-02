import { getDb } from "./db";
import { ALL_AXES, CORE_AXES, type AxisKey } from "@/config/axes";
import type { AxisDiff, FilterKey, Insight, InsightsResponse } from "./filters";

/** Mindestgröße beider Gruppen, damit ein Vergleich überhaupt geprüft wird */
export const INSIGHT_MIN_N = 15;
/** Mindestunterschied auf einer Achse (Skala −10…+10), damit es inhaltlich relevant ist */
export const INSIGHT_MIN_DIFF = 1;
/** Fehlerniveau über ALLE Vergleiche zusammen (Bonferroni) */
export const INSIGHT_ALPHA = 0.05;
export const MAX_INSIGHTS = 15;
/** Plätze, die für Auffälligkeiten zu Zusatzthemen reserviert sind */
export const EXTRA_SLOTS = 3;
export const CACHE_MS = 60_000;
/** Vielfaltsregeln: max. Auffälligkeiten pro Gruppe, Partei, Merkmal und zur "eigenen Partei" */
export const DIVERSITY = { perGroup: 2, perParty: 2, perDimension: 6, ownParty: 3 } as const;
/** Max. Achsen pro Satz */
export const MAX_AXES_PER_INSIGHT = 2;

const DIM_SQL: Record<FilterKey, string> = {
  age_group: "s.age_group",
  state: "s.state",
  area: "s.area",
  gender: "s.gender",
  last_vote: "s.last_vote",
  interest: "CAST(s.interest AS TEXT)",
  quadrant: `CASE
    WHEN s.self_econ < 0 AND s.self_social < 0 THEN 'lp'
    WHEN s.self_econ < 0 AND s.self_social > 0 THEN 'lk'
    WHEN s.self_econ > 0 AND s.self_social < 0 THEN 'rp'
    WHEN s.self_econ > 0 AND s.self_social > 0 THEN 'rk' END`,
};

/** Anzahl, Summe, Quadratsumme je Achse (Zusatzachsen können NULL sein → eigene Anzahl) */
type Sums = Record<AxisKey, { n: number; s: number; s2: number }>;
type Row = Record<string, number | string | null>;

const SUM_COLS = ALL_AXES.map((a) => `COUNT(r.${a}) AS ${a}_n, SUM(r.${a}) AS ${a}_s, SUM(r.${a}*r.${a}) AS ${a}_s2`).join(
  ", "
);

function toSums(row: Row): Sums {
  const out = {} as Sums;
  for (const a of ALL_AXES) {
    out[a] = { n: Number(row[`${a}_n`] ?? 0), s: Number(row[`${a}_s`] ?? 0), s2: Number(row[`${a}_s2`] ?? 0) };
  }
  return out;
}

/** Zweiseitiger p-Wert der Standardnormalverteilung (erfc nach Abramowitz & Stegun 7.1.26) */
function pTwoSided(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return poly * Math.exp(-x * x);
}

/** Welch-Test-Statistik (Normalapproximation, beide Gruppen ≥ INSIGHT_MIN_N) */
function axisDiff(axis: AxisKey, a: Sums[AxisKey], b: Sums[AxisKey]): AxisDiff | null {
  if (a.n < INSIGHT_MIN_N || b.n < INSIGHT_MIN_N) return null;
  const ma = a.s / a.n;
  const mb = b.s / b.n;
  const va = Math.max(0, (a.s2 - a.n * ma * ma) / (a.n - 1));
  const vb = Math.max(0, (b.s2 - b.n * mb * mb) / (b.n - 1));
  const se = Math.sqrt(va / a.n + vb / b.n);
  if (!(se > 0)) return null;
  return { axis, group: ma, rest: mb, diff: ma - mb, z: (ma - mb) / se, nGroup: a.n, nRest: b.n };
}

/** Max. 2 Achsen pro Satz; ein auffälliges Zusatzthema wird dabei nicht verdrängt */
function pickAxes(axes: AxisDiff[]): AxisDiff[] {
  if (axes.length <= MAX_AXES_PER_INSIGHT) return axes;
  const isCore = (d: AxisDiff) => (CORE_AXES as readonly string[]).includes(d.axis);
  const firstExtra = axes.find((d) => !isCore(d));
  if (!firstExtra || axes.slice(0, MAX_AXES_PER_INSIGHT).includes(firstExtra)) return axes.slice(0, MAX_AXES_PER_INSIGHT);
  return [axes[0], firstExtra];
}

/** Ungecachte Berechnung (für Tests direkt nutzbar) */
export function computeInsights(): InsightsResponse {
  const db = getDb();

  const totals = new Map<string, Sums>();
  for (const r of db.prepare(`SELECT r.party_id AS party, ${SUM_COLS} FROM ratings r GROUP BY r.party_id`).all() as Row[]) {
    totals.set(r.party as string, toSums(r));
  }

  type Candidate = { dim: FilterKey; value: string; party: string; diffs: AxisDiff[] };
  const candidates: Candidate[] = [];
  let tests = 0;

  for (const dim of Object.keys(DIM_SQL) as FilterKey[]) {
    const rows = db
      .prepare(
        `SELECT ${DIM_SQL[dim]} AS g, r.party_id AS party, ${SUM_COLS}
         FROM ratings r JOIN submissions s ON s.id = r.submission_id
         WHERE ${DIM_SQL[dim]} IS NOT NULL
         GROUP BY g, r.party_id`
      )
      .all() as Row[];

    for (const row of rows) {
      const party = row.party as string;
      const total = totals.get(party);
      if (!total) continue;
      const group = toSums(row);
      const diffs: AxisDiff[] = [];
      for (const axis of ALL_AXES) {
        const a = group[axis];
        // "Rest" = alle anderen Bewertungen dieser Partei (inkl. "keine Angabe")
        const b = { n: total[axis].n - a.n, s: total[axis].s - a.s, s2: total[axis].s2 - a.s2 };
        const d = axisDiff(axis, a, b);
        if (d) {
          tests++;
          diffs.push(d);
        }
      }
      if (diffs.length) candidates.push({ dim, value: String(row.g), party, diffs });
    }
  }

  // Bonferroni: Jeder einzelne Vergleich muss p < alpha / Anzahl Vergleiche erreichen
  const threshold = INSIGHT_ALPHA / Math.max(1, tests);
  const significant = candidates
    .map((c) => {
      const axes = c.diffs
        .filter((d) => Math.abs(d.diff) >= INSIGHT_MIN_DIFF && pTwoSided(d.z) < threshold)
        .sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff));
      return { ...c, axes, score: axes.length ? Math.abs(axes[0].diff) : 0 };
    })
    .filter((c) => c.axes.length > 0)
    .sort((x, y) => y.score - x.score);

  // Vielfalt: max. 2 pro Gruppe und pro Partei, 6 pro Merkmal, 3 zur "eigenen Partei"
  const count = new Map<string, number>();
  const bump = (k: string) => count.set(k, (count.get(k) ?? 0) + 1);
  const full = (k: string, max: number) => (count.get(k) ?? 0) >= max;
  const taken = new Set<string>();
  const picked: (typeof significant)[number][] = [];

  const pick = (list: typeof significant, limit: number) => {
    for (const c of list) {
      if (picked.length >= MAX_INSIGHTS || limit <= 0) return;
      const id = `${c.dim}:${c.value}:${c.party}`;
      if (taken.has(id)) continue;
      const keys: [string, number][] = [
        [`g:${c.dim}:${c.value}`, DIVERSITY.perGroup],
        [`p:${c.party}`, DIVERSITY.perParty],
        [`d:${c.dim}`, DIVERSITY.perDimension],
      ];
      if (c.dim === "last_vote" && c.value === c.party) keys.push(["own", DIVERSITY.ownParty]);
      if (keys.some(([k, max]) => full(k, max))) continue;
      keys.forEach(([k]) => bump(k));
      taken.add(id);
      picked.push(c);
      limit--;
    }
  };
  // Zusatzthemen haben weniger Antworten und meist kleinere Effekte → bis zu 3 Plätze reservieren
  pick(
    significant.filter((c) => c.axes.some((d) => !(CORE_AXES as readonly string[]).includes(d.axis))),
    EXTRA_SLOTS
  );
  pick(significant, MAX_INSIGHTS);
  picked.sort((x, y) => y.score - x.score);

  const insights: Insight[] = picked.map((c) => ({
    dim: c.dim,
    value: c.value,
    party: c.party,
    own: c.dim === "last_vote" && c.value === c.party,
    // Höchstens 2 Achsen pro Satz, sonst wird er unlesbar – Zusatzthema bleibt drin, wenn es auffällig ist
    axes: pickAxes(c.axes),
  }));

  return { insights, tests, minN: INSIGHT_MIN_N, minDiff: INSIGHT_MIN_DIFF, alpha: INSIGHT_ALPHA };
}

let cache: { at: number; value: InsightsResponse } | null = null;

export function getInsights(): InsightsResponse {
  const now = Date.now();
  if (!cache || now - cache.at > CACHE_MS) cache = { at: now, value: computeInsights() };
  return cache.value;
}
