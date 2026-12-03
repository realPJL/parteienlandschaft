// Beispieldaten: werden gezeigt, solange es zu wenige echte Teilnahmen gibt.
// Sie werden bei jedem Serverstart neu im Arbeitsspeicher erzeugt und landen NIE in der echten Datenbank.
import Database from "better-sqlite3";
import { createSchema, getDb } from "./db";
import { getTotalSubmissionsCached } from "./results";
import { PARTIES } from "@/config/parties";
import { ENUMS } from "@/config/profile";
import type { DataMode } from "./filters";

/** Ab so vielen echten Teilnahmen gibt es keine Beispieldaten mehr */
export const DEMO_UNTIL = 100;
/** Anzahl erfundener Abgaben in der Vorschau */
export const DEMO_SIZE = 800;
const DEMO_SEED = 2026;

// Grobe, frei erfundene "Wahrnehmungs"-Zentren – keine Messung, keine Expertenmeinung
const CENTER: Record<string, [number, number]> = {
  cdu: [4, 3], csu: [4, 5], spd: [-2, -1], gruene: [-3, -6], fdp: [7, -3], afd: [5, 8], linke: [-7, -4],
  bsw: [-5, 4], fw: [3, 3], volt: [0, -7], partei: [-3, -5], oedp: [-1, 1], piraten: [-1, -6], tierschutz: [-3, -3],
};
// Klima / Europa / Migration
const EXTRA: Record<string, [number, number, number]> = {
  cdu: [3, -2, 4], csu: [4, 1, 6], spd: [-2, -4, -1], gruene: [-8, -7, -6], fdp: [6, -3, 2], afd: [8, 9, 9],
  linke: [-5, -1, -5], bsw: [3, 5, 6], fw: [4, 2, 4], volt: [-6, -9, -5], partei: [-3, -3, -4], oedp: [-7, -2, 0],
  piraten: [-4, -5, -5], tierschutz: [-8, -3, -3],
};

/** Deterministischer Zufallsgenerator (mulberry32) */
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

/** Schreibt n erfundene Abgaben in db (für die Vorschau und `npm run seed`) */
export function generateFakeSubmissions(db: Database.Database, n: number, random: () => number = Math.random) {
  const pick = (a: readonly string[]) => (random() < 0.15 ? null : a[Math.floor(random() * a.length)]);
  const noise = () => (random() + random() + random() - 1.5) * 5;
  const clamp = (v: number) => Math.round(Math.max(-10, Math.min(10, v)) * 2) / 2;
  const now = Date.now();

  const sub = db.prepare(
    `INSERT INTO submissions (created_at, self_econ, self_social, age_group, state, area, gender, last_vote, interest)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const rat = db.prepare(
    "INSERT INTO ratings (submission_id, party_id, econ, social, climate, europe, migration) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  const ext = db.prepare(
    "UPDATE submissions SET extended_at = ?, self_climate = ?, self_europe = ?, self_migration = ? WHERE id = ?"
  );

  db.transaction(() => {
    for (let i = 0; i < n; i++) {
      const vote = pick(ENUMS.last_vote);
      const age = pick(ENUMS.age_group);
      const extended = random() < 0.5; // die Hälfte macht die Zusatzfragen
      const base = vote && CENTER[vote] ? CENTER[vote] : [noise(), noise()];
      const id = sub.run(
        now - Math.floor(random() * 30 * 86400_000),
        // Wählende verorten sich selbst etwas gemäßigter als ihre Partei
        clamp(base[0] * (vote && CENTER[vote] ? 0.7 : 1) + noise() / 2),
        clamp(base[1] * (vote && CENTER[vote] ? 0.7 : 1) + noise() / 2),
        age, pick(ENUMS.state), pick(ENUMS.area), pick(ENUMS.gender), vote,
        random() < 0.15 ? null : 1 + Math.floor(random() * 5)
      ).lastInsertRowid;
      for (const p of PARTIES) {
        if (random() < 0.2) continue;
        let [e, s] = CENTER[p.id];
        if (vote === p.id) {
          // Eigene Partei wird gemäßigter wahrgenommen
          e *= 0.6;
          s *= 0.6;
        } else if (vote && CENTER[vote]) {
          // Kontrasteffekt: andere Parteien wirken weiter weg von der eigenen Position
          e += (e - base[0]) * 0.25;
          s += (s - base[1]) * 0.25;
        }
        if (age === "18-24" && (p.id === "cdu" || p.id === "csu")) s += 1.5;
        let x: (number | null)[] = [null, null, null];
        if (extended) {
          x = EXTRA[p.id].map((v) => (random() < 0.1 ? null : clamp(v + noise())));
          if (vote === "afd" && p.id === "gruene" && x[2] != null) x[2] = clamp(x[2] - 2);
        }
        rat.run(id, p.id, clamp(e + noise()), clamp(s + noise()), ...x);
      }
      if (extended) {
        const sx = vote && EXTRA[vote] ? EXTRA[vote] : [noise(), noise(), noise()];
        ext.run(now, clamp(sx[0] + noise() / 2), clamp(sx[1] + noise() / 2), clamp(sx[2] + noise() / 2), id);
      }
    }
  })();
}

declare global {
  var __demoDb: Database.Database | undefined;
}

/** Datenbank im Arbeitsspeicher mit den Beispieldaten (einmal pro Serverprozess erzeugt) */
export function getDemoDb(): Database.Database {
  if (!globalThis.__demoDb) {
    const db = new Database(":memory:");
    createSchema(db);
    generateFakeSubmissions(db, DEMO_SIZE, rng(DEMO_SEED));
    globalThis.__demoDb = db;
  }
  return globalThis.__demoDb;
}

/**
 * Welche Daten gezeigt werden: Unter DEMO_UNTIL echten Teilnahmen standardmäßig die Beispieldaten,
 * mit wantReal (URL-Parameter echt=1) die echten. Ab DEMO_UNTIL immer die echten.
 */
export function resolveData(wantReal: boolean): { db: Database.Database; mode: DataMode } {
  const realTotal = getTotalSubmissionsCached();
  const demo = realTotal < DEMO_UNTIL && !wantReal;
  return { db: demo ? getDemoDb() : getDb(), mode: { demo, realTotal, until: DEMO_UNTIL } };
}
