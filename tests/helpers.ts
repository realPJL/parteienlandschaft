import { getDb } from "@/lib/db";
import { clearCache } from "@/lib/cache";

/** Deterministischer Zufallsgenerator (mulberry32), damit Tests reproduzierbar sind */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ungefähr normalverteilt (Summe von 3 Gleichverteilungen), Standardabweichung ≈ sd */
export const gauss = (r: () => number, sd: number) => (r() + r() + r() - 1.5) * 2 * sd;

type Sub = {
  self?: [number, number] | null;
  profile?: Partial<Record<"age_group" | "state" | "area" | "gender" | "last_vote", string>> & { interest?: number };
  ratings: Record<string, { econ: number; social: number; climate?: number | null; europe?: number | null; migration?: number | null }>;
  createdAt?: number;
  ipHash?: string | null;
};

/** Schreibt eine Abgabe direkt in die DB (ohne API) */
export function insert(s: Sub): number {
  const db = getDb();
  const p = s.profile ?? {};
  const id = Number(
    db
      .prepare(
        `INSERT INTO submissions (created_at, self_econ, self_social, age_group, state, area, gender, last_vote, interest, ip_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        s.createdAt ?? Date.now(),
        s.self?.[0] ?? null,
        s.self?.[1] ?? null,
        p.age_group ?? null,
        p.state ?? null,
        p.area ?? null,
        p.gender ?? null,
        p.last_vote ?? null,
        p.interest ?? null,
        s.ipHash ?? null
      ).lastInsertRowid
  );
  const stmt = db.prepare(
    "INSERT INTO ratings (submission_id, party_id, econ, social, climate, europe, migration) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  for (const [party, r] of Object.entries(s.ratings)) {
    stmt.run(id, party, r.econ, r.social, r.climate ?? null, r.europe ?? null, r.migration ?? null);
  }
  return id;
}

export function clearDb() {
  getDb().exec("DELETE FROM ratings; DELETE FROM submissions;");
  clearCache();
}
