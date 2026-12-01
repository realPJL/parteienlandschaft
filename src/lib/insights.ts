import { getDb } from "./db";
import type { AxisDiff, FilterKey, Insight, InsightsResponse } from "./filters";

/** Mindestgröße beider Gruppen, damit ein Vergleich überhaupt geprüft wird */
export const INSIGHT_MIN_N = 15;
/** Mindestunterschied auf einer Achse (Skala −10…+10), damit es inhaltlich relevant ist */
export const INSIGHT_MIN_DIFF = 1;
/** Fehlerniveau über ALLE Vergleiche zusammen (Bonferroni) */
export const INSIGHT_ALPHA = 0.05;
const MAX_INSIGHTS = 15;
const CACHE_MS = 60_000;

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

type Sums = { n: number; e: number; e2: number; s: number; s2: number };

/** Zweiseitiger p-Wert der Standardnormalverteilung (erfc nach Abramowitz & Stegun 7.1.26) */
function pTwoSided(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return poly * Math.exp(-x * x);
}

/** Welch-Test-Statistik (Normalapproximation, Gruppen ≥ 15) */
function axisDiff(a: Sums, b: Sums, sum: "e" | "s"): AxisDiff | null {
  const sq = sum === "e" ? "e2" : "s2";
  const ma = a[sum] / a.n;
  const mb = b[sum] / b.n;
  const va = Math.max(0, (a[sq] - a.n * ma * ma) / (a.n - 1));
  const vb = Math.max(0, (b[sq] - b.n * mb * mb) / (b.n - 1));
  const se = Math.sqrt(va / a.n + vb / b.n);
  if (!(se > 0)) return null;
  return { group: ma, rest: mb, diff: ma - mb, z: (ma - mb) / se };
}

function compute(): InsightsResponse {
  const db = getDb();

  const totals = new Map<string, Sums>();
  for (const r of db
    .prepare(
      `SELECT party_id AS party, COUNT(*) AS n, SUM(econ) AS e, SUM(econ*econ) AS e2, SUM(social) AS s, SUM(social*social) AS s2
       FROM ratings GROUP BY party_id`
    )
    .all() as (Sums & { party: string })[]) {
    totals.set(r.party, r);
  }

  type Candidate = Insight & { score: number };
  const candidates: Candidate[] = [];
  let tests = 0;

  for (const dim of Object.keys(DIM_SQL) as FilterKey[]) {
    const rows = db
      .prepare(
        `SELECT ${DIM_SQL[dim]} AS g, r.party_id AS party, COUNT(*) AS n,
                SUM(r.econ) AS e, SUM(r.econ*r.econ) AS e2, SUM(r.social) AS s, SUM(r.social*r.social) AS s2
         FROM ratings r JOIN submissions s ON s.id = r.submission_id
         WHERE ${DIM_SQL[dim]} IS NOT NULL
         GROUP BY g, r.party_id`
      )
      .all() as (Sums & { g: string; party: string })[];

    for (const a of rows) {
      const total = totals.get(a.party);
      if (!total) continue;
      // "Rest" = alle anderen Bewertungen dieser Partei (inkl. "keine Angabe")
      const b: Sums = { n: total.n - a.n, e: total.e - a.e, e2: total.e2 - a.e2, s: total.s - a.s, s2: total.s2 - a.s2 };
      if (a.n < INSIGHT_MIN_N || b.n < INSIGHT_MIN_N) continue;

      const econ = axisDiff(a, b, "e");
      const social = axisDiff(a, b, "s");
      tests += 2;
      candidates.push({
        dim,
        value: a.g,
        party: a.party,
        nGroup: a.n,
        nRest: b.n,
        own: dim === "last_vote" && a.g === a.party,
        econ: econ ?? undefined,
        social: social ?? undefined,
        score: 0,
      });
    }
  }

  // Bonferroni: Jeder einzelne Vergleich muss p < alpha / Anzahl Vergleiche erreichen
  const threshold = INSIGHT_ALPHA / Math.max(1, tests);
  const keep = (d?: AxisDiff) => d && Math.abs(d.diff) >= INSIGHT_MIN_DIFF && pTwoSided(d.z) < threshold;

  const significant: Candidate[] = [];
  for (const c of candidates) {
    const econ = keep(c.econ) ? c.econ : undefined;
    const social = keep(c.social) ? c.social : undefined;
    if (!econ && !social) continue;
    significant.push({ ...c, econ, social, score: Math.max(Math.abs(econ?.diff ?? 0), Math.abs(social?.diff ?? 0)) });
  }
  significant.sort((x, y) => y.score - x.score);

  // Vielfalt: max. 2 pro Gruppe und pro Partei, 6 pro Merkmal, 3 zur "eigenen Partei"
  const count = new Map<string, number>();
  const bump = (k: string) => count.set(k, (count.get(k) ?? 0) + 1);
  const full = (k: string, max: number) => (count.get(k) ?? 0) >= max;
  const insights: Insight[] = [];
  for (const c of significant) {
    const keys: [string, number][] = [
      [`g:${c.dim}:${c.value}`, 2],
      [`p:${c.party}`, 2],
      [`d:${c.dim}`, 6],
    ];
    if (c.own) keys.push(["own", 3]);
    if (keys.some(([k, max]) => full(k, max))) continue;
    keys.forEach(([k]) => bump(k));
    insights.push({
      dim: c.dim,
      value: c.value,
      party: c.party,
      nGroup: c.nGroup,
      nRest: c.nRest,
      own: c.own,
      econ: c.econ,
      social: c.social,
    });
    if (insights.length >= MAX_INSIGHTS) break;
  }

  return { insights, tests, minN: INSIGHT_MIN_N, minDiff: INSIGHT_MIN_DIFF, alpha: INSIGHT_ALPHA };
}

let cache: { at: number; value: InsightsResponse } | null = null;

export function getInsights(): InsightsResponse {
  const now = Date.now();
  if (!cache || now - cache.at > CACHE_MS) cache = { at: now, value: compute() };
  return cache.value;
}
