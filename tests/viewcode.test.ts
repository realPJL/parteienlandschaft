import { describe, expect, it } from "vitest";
import { PARTIES } from "@/config/parties";
import { decodeView, encodeView, VIEW_CODE_LENGTH } from "@/lib/viewcode";
import type { Mine } from "@/lib/filters";

const mine: Mine = {
  ratings: [
    { party: "spd", econ: -2.5, social: -1 },
    { party: "afd", econ: 10, social: -10 },
    { party: "volt", econ: 0, social: 7.5 },
  ],
  self: { econ: -3, social: 4.5 },
};

describe("Kompass-Link", () => {
  it("überträgt alle Einordnungen exakt (Hin- und Rückweg)", () => {
    const code = encodeView(mine, true);
    expect(code).toHaveLength(VIEW_CODE_LENGTH);
    expect(code).toMatch(/^[0-9a-zA-Z_]+$/);
    const view = decodeView(code)!;
    expect(view.ratings).toEqual([
      { party: "spd", econ: -2.5, social: -1 },
      { party: "afd", econ: 10, social: -10 },
      { party: "volt", econ: 0, social: 7.5 },
    ]);
    expect(view.self).toEqual({ econ: -3, social: 4.5 });
  });

  it("lässt die eigene Position weg, wenn sie nicht geteilt werden soll", () => {
    expect(decodeView(encodeView(mine, false))!.self).toBeNull();
    expect(decodeView(encodeView({ ...mine, self: null }, true))!.self).toBeNull();
  });

  it("rundet auf 0,5 und begrenzt auf −10…+10", () => {
    const v = decodeView(encodeView({ ratings: [{ party: "cdu", econ: 3.3, social: 12 }], self: null }, false))!;
    expect(v.ratings[0]).toEqual({ party: "cdu", econ: 3.5, social: 10 });
  });

  it("lehnt kaputte Codes ab", () => {
    const ok = encodeView(mine, true);
    expect(decodeView("")).toBeNull();
    expect(decodeView("kaputt")).toBeNull();
    expect(decodeView(ok + "0")).toBeNull(); // zu lang
    expect(decodeView("2" + ok.slice(1))).toBeNull(); // unbekannte Version
    expect(decodeView(ok.slice(0, 5) + "Z" + ok.slice(6))).toBeNull(); // Index > 40
    expect(decodeView(ok.slice(0, 5) + "-" + ok.slice(6))).toBeNull(); // fremdes Zeichen
    expect(decodeView("1" + "_".repeat(VIEW_CODE_LENGTH - 1))).toBeNull(); // keine Partei eingeordnet
  });

  it("hat genau ein Zeichenpaar pro Partei plus eigene Position", () => {
    expect(VIEW_CODE_LENGTH).toBe(1 + (PARTIES.length + 1) * 2);
  });
});
