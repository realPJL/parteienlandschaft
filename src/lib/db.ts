import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), "data", "app.db");

declare global {
  var __db: Database.Database | undefined;
}

function init(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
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
  return db;
}

export function getDb(): Database.Database {
  if (!globalThis.__db) globalThis.__db = init();
  return globalThis.__db;
}

export const IP_HASH_TTL_MS = 3600_000;

/** IP-Hashes werden nur für das Rate-Limit gebraucht und nach einer Stunde gelöscht. */
export function purgeIpHashes(now = Date.now()) {
  getDb()
    .prepare("UPDATE submissions SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at <= ?")
    .run(now - IP_HASH_TTL_MS);
}
