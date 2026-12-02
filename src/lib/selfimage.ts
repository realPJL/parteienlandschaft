import type Database from "better-sqlite3";
import { getDb } from "./db";
import { ALL_AXES, type AxisKey } from "@/config/axes";
import { PARTIES } from "@/config/parties";
import { INSIGHT_ALPHA, INSIGHT_MIN_DIFF, INSIGHT_MIN_N } from "./insights";
import { MIN_N } from "./results";
import { pTwoSided, SUM_COLS, toSums, welch, type Row, type Sums } from "./stats";
import type { AxisDiff, Mean, SelfImageParty, SelfImageResponse } from "./filters";

export const SELF_IMAGE_CACHE_MS = 60_000;

const EMPTY = toSums(undefined);

function means(s: Sums): Partial<Record<AxisKey, Mean>> {
  const out: Partial<Record<AxisKey, Mean>> = {};
  for (const a of ALL_AXES) if (s[a].n >= MIN_N) out[a] = { mean: s[a].s / s[a].n, n: s[a].n };
  return out;
}

/**
 * Eigenbild = wie die Wählenden einer Partei (letzte Wahl) sie einordnen,
 * Fremdbild = wie alle anderen Teilnehmenden sie einordnen (inkl. "keine Angabe").
 * Ungecachte Berechnung (für Tests direkt nutzbar).
 */
export function computeSelfImage(db: Database.Database = getDb()): SelfImageResponse {
  const rows = db
    .prepare(
      `SELECT r.party_id AS party, (s.last_vote IS r.party_id) AS own, ${SUM_COLS}
       FROM ratings r JOIN valid_submissions s ON s.id = r.submission_id
       GROUP BY r.party_id, own`
    )
    .all() as Row[];
  const sums = new Map(rows.map((r) => [`${r.party}:${r.own}`, toSums(r)]));

  const voterRows = db
    .prepare(
      `SELECT last_vote AS party, COUNT(*) AS n, AVG(self_econ) AS econ, AVG(self_social) AS social
       FROM valid_submissions WHERE last_vote IS NOT NULL AND self_econ IS NOT NULL GROUP BY last_vote`
    )
    .all() as { party: string; n: number; econ: number; social: number }[];
  const voterMap = new Map(voterRows.map((v) => [v.party, v]));

  let tests = 0;
  const draft = PARTIES.map((p) => {
    const own = sums.get(`${p.id}:1`) ?? EMPTY;
    const rest = sums.get(`${p.id}:0`) ?? EMPTY;
    const diffs: AxisDiff[] = [];
    for (const axis of ALL_AXES) {
      const d = welch(axis, own[axis], rest[axis], INSIGHT_MIN_N);
      if (d) {
        tests++;
        diffs.push(d);
      }
    }
    return { p, own, rest, diffs };
  });

  // Bonferroni über alle Vergleiche dieser Seite
  const threshold = INSIGHT_ALPHA / Math.max(1, tests);

  const parties: SelfImageParty[] = draft.map(({ p, own, rest, diffs }) => {
    const ownM = means(own);
    const restM = means(rest);
    const v = voterMap.get(p.id);
    const voters = v && v.n >= MIN_N ? { econ: v.econ, social: v.social, n: v.n } : null;
    const toVoters =
      voters && ownM.econ && ownM.social && restM.econ && restM.social
        ? {
            own: Math.hypot(ownM.econ.mean - voters.econ, ownM.social.mean - voters.social),
            rest: Math.hypot(restM.econ.mean - voters.econ, restM.social.mean - voters.social),
          }
        : null;
    return {
      party: p.id,
      nOwn: own.econ.n,
      own: ownM,
      rest: restM,
      voters,
      axes: diffs
        .map((d) => ({
          ...d,
          significant: Math.abs(d.diff) >= INSIGHT_MIN_DIFF && pTwoSided(d.z) < threshold,
        }))
        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)),
      toVoters,
    };
  });

  return { parties, tests, alpha: INSIGHT_ALPHA, minN: MIN_N, testMinN: INSIGHT_MIN_N, minDiff: INSIGHT_MIN_DIFF };
}

const cache = new Map<Database.Database, { at: number; value: SelfImageResponse }>();

/** Gecacht pro Datenbank (echte Daten bzw. Beispieldaten) */
export function getSelfImage(db: Database.Database = getDb()): SelfImageResponse {
  const now = Date.now();
  const hit = cache.get(db);
  if (hit && now - hit.at <= SELF_IMAGE_CACHE_MS) return hit.value;
  const value = computeSelfImage(db);
  cache.set(db, { at: now, value });
  return value;
}
