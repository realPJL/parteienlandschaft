import { describe, expect, it } from "vitest";
import { checkPlausibility, fingerprint, FLAG, minDurationMs } from "@/lib/plausibility";
import { issueTicket, ticketAge } from "@/lib/ticket";

const r = (party: string, econ: number, social: number) => ({ party, econ, social });
const normal = [r("spd", -2, -1), r("cdu", 4, 3), r("gruene", -3, -6), r("afd", 6, 8.5), r("fdp", 7, -3)];
const slow = 10 * 60_000;

describe("Plausibilitätsprüfung", () => {
  it("lässt eine normale Abgabe durch", () => {
    expect(checkPlausibility(normal, slow, false)).toBe(0);
  });

  it("zu schnell: Grenze hängt von der Zahl der Parteien ab", () => {
    const min = minDurationMs(normal.length);
    expect(checkPlausibility(normal, min - 1, false)).toBe(FLAG.FAST);
    expect(checkPlausibility(normal, min, false)).toBe(0);
  });

  it("ohne gültiges Ticket", () => {
    expect(checkPlausibility(normal, null, false)).toBe(FLAG.NO_TICKET);
  });

  it("nur Extremwerte (ab 5 Parteien, ab 80 %)", () => {
    const ext = ["spd", "cdu", "gruene", "afd", "fdp"].map((p, i) => r(p, i % 2 ? 10 : -10, i % 3 ? 10 : -10));
    expect(checkPlausibility(ext, slow, false)).toBe(FLAG.EXTREME);
    // 8 von 10 Werten am Rand → noch markiert, 7 von 10 → nicht
    const eight = [...ext.slice(0, 4), r("fdp", 2, 3)];
    expect(checkPlausibility(eight, slow, false)).toBe(FLAG.EXTREME);
    const seven = [...ext.slice(0, 3), r("afd", 10, 1), r("fdp", 2, 3)];
    expect(checkPlausibility(seven, slow, false)).toBe(0);
    // nur 4 Parteien → keine Aussage
    expect(checkPlausibility(ext.slice(0, 4), slow, false)).toBe(0);
  });

  it("alles auf einem Punkt (ab 3 Parteien)", () => {
    const same = ["spd", "cdu", "gruene"].map((p) => r(p, 0, 0));
    expect(checkPlausibility(same, slow, false)).toBe(FLAG.SAME);
    expect(checkPlausibility(same.slice(0, 2), slow, false)).toBe(0);
  });

  it("doppelt (ab 5 Parteien) und Kombinationen", () => {
    expect(checkPlausibility(normal, slow, true)).toBe(FLAG.DUPLICATE);
    expect(checkPlausibility(normal.slice(0, 4), slow, true)).toBe(0);
    expect(checkPlausibility(normal, null, true)).toBe(FLAG.NO_TICKET | FLAG.DUPLICATE);
  });

  it("Fingerabdruck ist unabhängig von der Reihenfolge und unterscheidet Werte", () => {
    expect(fingerprint(normal)).toBe(fingerprint([...normal].reverse()));
    expect(fingerprint(normal)).not.toBe(fingerprint([...normal.slice(1), r("spd", -2, -0.5)]));
  });
});

describe("Start-Ticket", () => {
  it("liefert das Alter eines echten Tickets", () => {
    const t = issueTicket(1_000_000);
    expect(ticketAge(t, 1_060_000)).toBe(60_000);
  });
  it("lehnt Fälschungen, fremde Formate und Zukunft ab", () => {
    const t = issueTicket(1_000_000);
    const [ts, sig] = t.split(".");
    expect(ticketAge(`${Number(ts) - 600_000}.${sig}`, 1_060_000)).toBeNull(); // Zeit zurückgedreht
    expect(ticketAge(`${ts}.${"0".repeat(32)}`, 1_060_000)).toBeNull();
    expect(ticketAge("kaputt", 1_060_000)).toBeNull();
    expect(ticketAge(null, 1_060_000)).toBeNull();
    expect(ticketAge(t, 999_000)).toBeNull();
  });
});
