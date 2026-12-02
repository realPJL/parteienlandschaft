// Kodiert die eigene Einordnung in einen kurzen Link-Code (client- und serverseitig nutzbar).
// Nichts davon wird auf dem Server gespeichert – alles steckt im Link selbst.
//
// Format Version 1 (31 Zeichen):
//   "1" + für jede Partei in der Reihenfolge von PARTIES 2 Zeichen (Wirtschaft, Gesellschaft)
//       + 2 Zeichen eigene Position
//   Werte −10…+10 in 0,5-Schritten = 41 Stufen → je 1 Zeichen aus ALPHABET; "__" = nicht angegeben.
// Die Reihenfolge von PARTIES ist Teil des Formats: Kommen Parteien dazu, braucht es Version "2"
// (Version 1 dann weiter mit der alten Liste dekodieren), damit alte Links gültig bleiben.
import { AXIS_MAX, AXIS_MIN } from "@/config/axes";
import { PARTIES } from "@/config/parties";
import type { Mine } from "./filters";

const VERSION = "1";
const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const STEPS = (AXIS_MAX - AXIS_MIN) * 2; // 40 → Indizes 0…40
const EMPTY = "__";
const V1_PARTIES = PARTIES.map((p) => p.id);
export const VIEW_CODE_LENGTH = 1 + (V1_PARTIES.length + 1) * 2;

export type Point = { econ: number; social: number };
export type View = { ratings: ({ party: string } & Point)[]; self: Point | null };

const enc = (v: number) => {
  const i = Math.round((Math.max(AXIS_MIN, Math.min(AXIS_MAX, v)) - AXIS_MIN) * 2);
  return ALPHABET[i];
};
const encPoint = (p: Point | null | undefined) => (p ? enc(p.econ) + enc(p.social) : EMPTY);

export function encodeView(mine: Mine, withSelf: boolean): string {
  const byParty = new Map(mine.ratings.map((r) => [r.party, r]));
  return VERSION + V1_PARTIES.map((id) => encPoint(byParty.get(id))).join("") + encPoint(withSelf ? mine.self : null);
}

function decPoint(s: string): Point | null | undefined {
  if (s === EMPTY) return null;
  const [a, b] = [ALPHABET.indexOf(s[0]), ALPHABET.indexOf(s[1])];
  if (a < 0 || b < 0 || a > STEPS || b > STEPS) return undefined; // ungültig
  return { econ: AXIS_MIN + a / 2, social: AXIS_MIN + b / 2 };
}

/** null bei jedem Formatfehler oder wenn keine einzige Partei eingeordnet ist */
export function decodeView(code: string): View | null {
  if (code.length !== VIEW_CODE_LENGTH || code[0] !== VERSION) return null;
  const ratings: View["ratings"] = [];
  for (let i = 0; i < V1_PARTIES.length; i++) {
    const p = decPoint(code.slice(1 + i * 2, 3 + i * 2));
    if (p === undefined) return null;
    if (p) ratings.push({ party: V1_PARTIES[i], ...p });
  }
  const self = decPoint(code.slice(-2));
  if (self === undefined || ratings.length === 0) return null;
  return { ratings, self };
}
