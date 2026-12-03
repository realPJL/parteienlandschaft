import type Database from "better-sqlite3";
import { getDb } from "./db";
import { cached } from "./cache";
import { PARTIES } from "@/config/parties";
import { ENUMS } from "@/config/profile";
import { EXTRA_AXES } from "@/config/axes";
import { FILTER_KEYS, type AxisStat, type ExtraStats, type Filters, type PartyResult, type ResultsResponse } from "./filters";
export * from "./filters";

export const MIN_N = 5;
/** Stichprobe an Einzelpunkten pro Partei für die Darstellung */
export const POINTS_PER_PARTY = 150;

const QUADRANT_SQL: Record<string, string> = {
  lp: "s.self_econ < 0 AND s.self_social < 0",
  lk: "s.self_econ < 0 AND s.self_social > 0",
  rp: "s.self_econ > 0 AND s.self_social < 0",
  rk: "s.self_econ > 0 AND s.self_social > 0",
};

/** Übernimmt nur gültige Filterwerte aus beliebigen Query-Parametern. */
export function parseFilters(params: URLSearchParams): Filters {
  const f: Filters = {};
  for (const key of ["age_group", "state", "area", "gender", "last_vote"] as const) {
    const v = params.get(key);
    if (v && (ENUMS[key] as readonly string[]).includes(v)) f[key] = v;
  }
  const interest = params.get("interest");
  if (interest && /^[1-5]$/.test(interest)) f.interest = interest;
  const q = params.get("quadrant");
  if (q && q in QUADRANT_SQL) f.quadrant = q;
  return f;
}

/** invert = alle Abgaben, die NICHT auf die Filter passen ("alle anderen") */
function whereClause(f: Filters, invert = false) {
  const parts: string[] = [];
  const args: (string | number)[] = [];
  for (const key of ["age_group", "state", "area", "gender", "last_vote"] as const) {
    if (f[key]) {
      parts.push(`s.${key} = ?`);
      args.push(f[key]!);
    }
  }
  if (f.interest) {
    parts.push("s.interest = ?");
    args.push(Number(f.interest));
  }
  if (f.quadrant) parts.push(QUADRANT_SQL[f.quadrant]);
  if (!parts.length) return { sql: invert ? "WHERE 0" : "", args };
  const cond = parts.map((p) => `(${p})`).join(" AND ");
  // COALESCE: fehlende Angaben (NULL) zählen bei "alle anderen" mit dazu
  return { sql: invert ? `WHERE NOT COALESCE(${cond}, 0)` : `WHERE ${cond}`, args };
}

const sd = (sumSq: number, mean: number, n: number) =>
  n > 1 ? Math.sqrt(Math.max(0, sumSq / n - mean * mean)) : 0;

/** SQL-Spalten für Anzahl, Mittel und Mittel der Quadrate jeder Zusatzachse */
const extraCols = (prefix: string) =>
  EXTRA_AXES.map(
    (a) => `COUNT(${prefix}${a}) AS ${a}_n, AVG(${prefix}${a}) AS ${a}_m, AVG(${prefix}${a} * ${prefix}${a}) AS ${a}_m2`
  ).join(", ");

function extraStats(row: Record<string, number | null> | undefined, hideBelow: number): ExtraStats {
  const out = {} as ExtraStats;
  for (const a of EXTRA_AXES) {
    const n = (row?.[`${a}_n`] as number) ?? 0;
    const m = row?.[`${a}_m`];
    out[a] =
      n === 0 || m == null || n < hideBelow
        ? null
        : ({ mean: m, sd: sd((row![`${a}_m2`] as number) * n, m, n), n } satisfies AxisStat);
  }
  return out;
}

export function getResults(f: Filters, invert = false, db: Database.Database = getDb()): ResultsResponse {
  const { sql, args } = whereClause(f, invert);
  const filtered = invert || Object.keys(f).length > 0;

  const total = (db.prepare(`SELECT COUNT(*) AS c FROM valid_submissions s ${sql}`).get(...args) as { c: number }).c;

  const aggRows = db
    .prepare(
      `SELECT r.party_id AS party, COUNT(*) AS n,
              AVG(r.econ) AS econ, AVG(r.social) AS social,
              AVG(r.econ * r.econ) AS econSq, AVG(r.social * r.social) AS socialSq,
              ${extraCols("r.")}
       FROM ratings r JOIN valid_submissions s ON s.id = r.submission_id
       ${sql} GROUP BY r.party_id`
    )
    .all(...args) as ({ party: string; n: number; econ: number; social: number; econSq: number; socialSq: number } &
    Record<string, number | null>)[];
  const agg = new Map(aggRows.map((r) => [r.party, r]));

  const pointsStmt = db.prepare(
    `SELECT r.econ, r.social FROM ratings r JOIN valid_submissions s ON s.id = r.submission_id
     ${sql ? sql + " AND" : "WHERE"} r.party_id = ? ORDER BY RANDOM() LIMIT ${POINTS_PER_PARTY}`
  );

  const minExtra = filtered ? MIN_N : 1;
  const parties: PartyResult[] = PARTIES.map((p) => {
    const a = agg.get(p.id);
    const n = a?.n ?? 0;
    const hidden = filtered && n < MIN_N;
    const extra = extraStats(a, minExtra);
    if (!a || hidden) {
      return { party: p.id, n, hidden, econ: null, social: null, sdEcon: null, sdSocial: null, points: [], extra };
    }
    const points = (pointsStmt.all(...args, p.id) as { econ: number; social: number }[]).map(
      (r) => [r.econ, r.social] as [number, number]
    );
    return {
      party: p.id,
      n,
      hidden,
      econ: a.econ,
      social: a.social,
      sdEcon: sd(a.econSq * n, a.econ, n),
      sdSocial: sd(a.socialSq * n, a.social, n),
      points,
      extra,
    };
  });

  const selfWhere = sql ? `${sql} AND s.self_econ IS NOT NULL` : "WHERE s.self_econ IS NOT NULL";
  const selfAgg = db
    .prepare(`SELECT COUNT(*) AS n, AVG(s.self_econ) AS econ, AVG(s.self_social) AS social FROM valid_submissions s ${selfWhere}`)
    .get(...args) as { n: number; econ: number | null; social: number | null };
  const selfHidden = filtered && selfAgg.n < MIN_N;
  const selfExtra = extraStats(
    db.prepare(`SELECT ${extraCols("s.self_")} FROM valid_submissions s ${sql}`).get(...args) as Record<string, number | null>,
    minExtra
  );
  const extended = (
    db
      .prepare(`SELECT COUNT(*) AS c FROM valid_submissions s ${sql ? `${sql} AND` : "WHERE"} s.extended_at IS NOT NULL`)
      .get(...args) as { c: number }
  ).c;
  const selfPoints = selfHidden
    ? []
    : (
        db
          .prepare(`SELECT s.self_econ AS econ, s.self_social AS social FROM valid_submissions s ${selfWhere} ORDER BY RANDOM() LIMIT 300`)
          .all(...args) as { econ: number; social: number }[]
      ).map((r) => [r.econ, r.social] as [number, number]);

  return {
    total,
    filtered,
    minN: MIN_N,
    parties,
    self: {
      n: selfAgg.n,
      econ: selfHidden ? null : selfAgg.econ,
      social: selfHidden ? null : selfAgg.social,
      points: selfPoints,
      extra: selfExtra,
    },
    extended,
  };
}

export function getTotalSubmissions(db: Database.Database = getDb()): number {
  return (db.prepare("SELECT COUNT(*) AS c FROM valid_submissions").get() as { c: number }).c;
}

/** Wie getResults, aber kurz zwischengespeichert (siehe cache.ts) – für alle Seiten und APIs */
export function getResultsCached(f: Filters, invert = false, db: Database.Database = getDb()): ResultsResponse {
  const key = `results:${invert ? 1 : 0}:${FILTER_KEYS.map((k) => f[k] ?? "").join("|")}`;
  return cached(db, key, () => getResults(f, invert, db));
}

/** Wie getTotalSubmissions, aber kurz zwischengespeichert */
export function getTotalSubmissionsCached(db: Database.Database = getDb()): number {
  return cached(db, "total", () => getTotalSubmissions(db));
}
