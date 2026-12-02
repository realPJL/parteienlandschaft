// Umrechnung für den Zieh-Kompass (reine Funktionen, getestet in tests/picker.test.ts)
import { AXIS_MAX, AXIS_MIN } from "@/config/axes";

const clamp = (v: number) => Math.max(AXIS_MIN, Math.min(AXIS_MAX, v));
const snap = (v: number) => Math.round(v * 2) / 2 || 0; // 0,5er-Schritte, kein −0

/**
 * Anteil 0…1 entlang einer Achse der Kompassfläche → Wert −10…+10 (auf 0,5 gerastert, begrenzt).
 * invert: für die y-Achse (oben = +10 = konservativ).
 */
export function valueFromFraction(f: number, invert = false): number {
  const t = Math.max(0, Math.min(1, invert ? 1 - f : f));
  return snap(clamp(AXIS_MIN + t * (AXIS_MAX - AXIS_MIN)));
}

/** Tastatursteuerung: noch kein Wert → von der Mitte aus starten */
export function stepValue(v: number | null, delta: number): number {
  return snap(clamp((v ?? 0) + delta));
}
