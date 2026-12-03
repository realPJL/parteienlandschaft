// Kurzzeit-Cache für Auswertungen, die bei jedem Seitenaufruf gebraucht werden (Ergebnisse, Teilnahmezahl).
// Schützt die DB vor Lastspitzen, z.B. wenn der eingebettete Kompass auf einer großen Seite läuft.
//
// Ein Eintrag gilt höchstens CACHE_MAX_MS. Kommt eine neue Abgabe dazu (invalidateCache), wird er nach
// CACHE_MIN_MS neu berechnet: Bei wenig Betrieb sieht man die eigene Abgabe also sofort, bei viel Betrieb
// wird trotzdem höchstens alle paar Sekunden neu gerechnet.
import type Database from "better-sqlite3";

export const CACHE_MAX_MS = 60_000;
export const CACHE_MIN_MS = 5_000;
/** Obergrenze pro Datenbank, damit beliebige Filterkombinationen den Speicher nicht füllen */
export const CACHE_MAX_ENTRIES = 1000;

type Entry = { at: number; version: number; value: unknown };

const store = new Map<Database.Database, Map<string, Entry>>();
let version = 0;

/** Nach jeder Änderung an den Daten aufrufen (neue Abgabe, Ergänzung) */
export function invalidateCache() {
  version++;
}

/** Leert den Cache komplett (für Tests, die direkt in die DB schreiben) */
export function clearCache() {
  store.clear();
}

export function cached<T>(db: Database.Database, key: string, compute: () => T, now = Date.now()): T {
  let entries = store.get(db);
  if (!entries) store.set(db, (entries = new Map()));

  const hit = entries.get(key);
  if (hit) {
    const age = now - hit.at;
    if (age < CACHE_MIN_MS || (age < CACHE_MAX_MS && hit.version === version)) return hit.value as T;
    entries.delete(key);
  }

  const value = compute();
  // Map behält die Einfügereihenfolge: der erste Eintrag ist der älteste
  if (entries.size >= CACHE_MAX_ENTRIES) entries.delete(entries.keys().next().value!);
  entries.set(key, { at: now, version, value });
  return value;
}
