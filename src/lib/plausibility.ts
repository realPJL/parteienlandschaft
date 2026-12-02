// Plausibilitätsprüfung: offensichtlich unplausible Abgaben werden markiert (nicht gelöscht)
// und zählen in keiner Auswertung mit. Die Regeln stehen auch auf der Methodik-Seite.
import crypto from "node:crypto";
import { AXIS_MAX } from "@/config/axes";

export const FLAG = {
  FAST: 1,
  NO_TICKET: 2,
  EXTREME: 4,
  SAME: 8,
  DUPLICATE: 16,
} as const;
export type FlagName = keyof typeof FLAG;

/** Mindest-Ausfülldauer: Grundzeit + Zeit pro eingeordneter Partei */
export const MIN_BASE_MS = 5_000;
export const MIN_PER_PARTY_MS = 1_500;
/** "Nur Extremwerte": ab so vielen Parteien und diesem Anteil an Werten bei ±10 */
export const EXTREME_MIN_PARTIES = 5;
export const EXTREME_SHARE = 0.8;
/** "Alles auf einem Punkt": ab so vielen Parteien */
export const SAME_MIN_PARTIES = 3;
/** "Doppelt": identische Einordnungen innerhalb dieses Zeitraums, ab so vielen Parteien */
export const DUPLICATE_WINDOW_MS = 24 * 3600_000;
export const DUPLICATE_MIN_PARTIES = 5;

type Rating = { party: string; econ: number; social: number };

export const minDurationMs = (parties: number) => MIN_BASE_MS + MIN_PER_PARTY_MS * parties;

/** Fingerabdruck der Einordnungen (unabhängig von der Reihenfolge) – nicht personenbezogen */
export function fingerprint(ratings: Rating[]): string {
  const canon = [...ratings]
    .sort((a, b) => a.party.localeCompare(b.party))
    .map((r) => `${r.party}:${r.econ}:${r.social}`)
    .join("|");
  return crypto.createHash("sha256").update(canon).digest("hex").slice(0, 32);
}

/**
 * Bitmaske der ausgelösten Regeln (0 = plausibel).
 * durationMs = null → kein gültiges Start-Ticket. duplicate = gleiche Einordnungen kürzlich schon gesehen.
 */
export function checkPlausibility(ratings: Rating[], durationMs: number | null, duplicate: boolean): number {
  let flags = 0;
  const n = ratings.length;
  if (durationMs === null) flags |= FLAG.NO_TICKET;
  else if (durationMs < minDurationMs(n)) flags |= FLAG.FAST;

  const values = ratings.flatMap((r) => [r.econ, r.social]);
  const extreme = values.filter((v) => Math.abs(v) >= AXIS_MAX).length;
  if (n >= EXTREME_MIN_PARTIES && extreme / values.length >= EXTREME_SHARE) flags |= FLAG.EXTREME;

  if (n >= SAME_MIN_PARTIES && ratings.every((r) => r.econ === ratings[0].econ && r.social === ratings[0].social)) {
    flags |= FLAG.SAME;
  }
  if (duplicate && n >= DUPLICATE_MIN_PARTIES) flags |= FLAG.DUPLICATE;
  return flags;
}
