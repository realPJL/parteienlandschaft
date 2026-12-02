// Live-Zahlen zur Plausibilitätsprüfung (für die Methodik-Seite)
import { getDb } from "./db";
import { FLAG, type FlagName } from "./plausibility";

export function getFlagStats(): { total: number; flagged: number; byFlag: Record<FlagName, number> } {
  const db = getDb();
  const sums = (Object.keys(FLAG) as FlagName[])
    .map((k) => `SUM(CASE WHEN flags & ${FLAG[k]} THEN 1 ELSE 0 END) AS ${k}`)
    .join(", ");
  const row = db
    .prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN flags != 0 THEN 1 ELSE 0 END) AS flagged, ${sums} FROM submissions`)
    .get() as Record<string, number | null>;
  const byFlag = {} as Record<FlagName, number>;
  for (const k of Object.keys(FLAG) as FlagName[]) byFlag[k] = row[k] ?? 0;
  return { total: row.total ?? 0, flagged: row.flagged ?? 0, byFlag };
}
