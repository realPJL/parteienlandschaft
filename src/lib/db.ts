import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { EXTRA_AXES } from "@/config/axes";

const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), "data", "app.db");

declare global {
  var __db: Database.Database | undefined;
}

function init(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  createSchema(db);
  return db;
}

/** Legt Tabellen an bzw. migriert sie (auch für die Beispieldaten-DB im Arbeitsspeicher) */
export function createSchema(db: Database.Database) {
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS submissions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at  INTEGER NOT NULL,
      self_econ   REAL,
      self_social REAL,
      age_group   TEXT,
      state       TEXT,
      area        TEXT,
      gender      TEXT,
      last_vote   TEXT,
      interest    INTEGER,
      ip_hash     TEXT
    );
    CREATE TABLE IF NOT EXISTS ratings (
      submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
      party_id      TEXT NOT NULL,
      econ          REAL NOT NULL,
      social        REAL NOT NULL,
      PRIMARY KEY (submission_id, party_id)
    );
    CREATE INDEX IF NOT EXISTS idx_ratings_party ON ratings(party_id);
    CREATE INDEX IF NOT EXISTS idx_sub_ip ON submissions(ip_hash, created_at);
  `);
  migrate(db);
}

/** Ergänzt fehlende Spalten in bestehenden Datenbanken (idempotent) */
function migrate(db: Database.Database) {
  const columns = (table: string) =>
    new Set((db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name));
  const add = (table: string, column: string, type: string) => {
    if (!columns(table).has(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  };
  // Optionale Zusatzachsen (v2)
  for (const axis of EXTRA_AXES) {
    add("ratings", axis, "REAL");
    add("submissions", `self_${axis}`, "REAL");
  }
  // Token, um die eigene Abgabe kurz danach um die Zusatzachsen zu ergänzen (nur als Hash gespeichert)
  add("submissions", "extend_token_hash", "TEXT");
  add("submissions", "extended_at", "INTEGER");
  // Plausibilitätsprüfung (v3): markierte Abgaben bleiben gespeichert, zählen aber nirgends mit
  add("submissions", "flags", "INTEGER NOT NULL DEFAULT 0");
  add("submissions", "duration_ms", "INTEGER");
  add("submissions", "fingerprint", "TEXT");
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sub_fingerprint ON submissions(fingerprint, created_at);
    -- Alle Auswertungen lesen nur hieraus
    CREATE VIEW IF NOT EXISTS valid_submissions AS SELECT * FROM submissions WHERE flags = 0;
  `);
}

export function getDb(): Database.Database {
  if (!globalThis.__db) globalThis.__db = init();
  return globalThis.__db;
}

export const IP_HASH_TTL_MS = 3600_000;

/** IP-Hashes (Rate-Limit) und Ergänzungs-Tokens werden nach einer Stunde gelöscht. */
export function purgeIpHashes(now = Date.now()) {
  const db = getDb();
  db.prepare("UPDATE submissions SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at <= ?").run(
    now - IP_HASH_TTL_MS
  );
  // Ergänzungs-Token gilt ebenfalls nur eine Stunde
  db.prepare(
    "UPDATE submissions SET extend_token_hash = NULL WHERE extend_token_hash IS NOT NULL AND created_at <= ?"
  ).run(now - IP_HASH_TTL_MS);
}
