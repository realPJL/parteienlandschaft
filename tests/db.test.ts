import { describe, expect, it } from "vitest";
import Database from "better-sqlite3";

describe("DB-Migration", () => {
  it("ergänzt die neuen Spalten in einer DB im alten Schema, ohne Daten zu verlieren", async () => {
    // Alte DB (Stand vor den Zusatzachsen) an DB_PATH anlegen, bevor die App sie öffnet
    const old = new Database(process.env.DB_PATH!);
    old.exec(`
      CREATE TABLE submissions (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL,
        self_econ REAL, self_social REAL, age_group TEXT, state TEXT, area TEXT, gender TEXT,
        last_vote TEXT, interest INTEGER, ip_hash TEXT);
      CREATE TABLE ratings (submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        party_id TEXT NOT NULL, econ REAL NOT NULL, social REAL NOT NULL, PRIMARY KEY (submission_id, party_id));
      INSERT INTO submissions (created_at, self_econ, self_social) VALUES (1, -1, 2);
      INSERT INTO ratings VALUES (1, 'spd', -2, -1);
    `);
    old.close();

    const { getDb } = await import("@/lib/db");
    const db = getDb();
    const cols = (t: string) => (db.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name);

    expect(cols("ratings")).toEqual(expect.arrayContaining(["climate", "europe", "migration"]));
    expect(cols("submissions")).toEqual(
      expect.arrayContaining(["self_climate", "self_europe", "self_migration", "extend_token_hash", "extended_at"])
    );
    expect(db.prepare("SELECT econ, social, climate FROM ratings").get()).toEqual({ econ: -2, social: -1, climate: null });

    // Zweiter Durchlauf darf nichts kaputt machen
    globalThis.__db = undefined;
    expect(() => getDb()).not.toThrow();
  });
});
