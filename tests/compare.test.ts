import { describe as suite, expect, it } from "vitest";
import { compare, describe, MIN_COMPARE_N } from "@/lib/compare";
import type { ExtraStats, PartyResult, ResultsResponse } from "@/lib/filters";

const noExtra: ExtraStats = { climate: null, europe: null, migration: null };

function party(id: string, econ: number, social: number, n = 50, extra: Partial<ExtraStats> = {}): PartyResult {
  return { party: id, n, hidden: false, econ, social, sdEcon: 1, sdSocial: 1, points: [], extra: { ...noExtra, ...extra } };
}

function results(parties: PartyResult[]): ResultsResponse {
  return {
    total: 100,
    filtered: false,
    minN: 5,
    parties,
    self: { n: 0, econ: null, social: null, points: [], extra: noExtra },
    extended: 0,
  };
}

suite("compare", () => {
  const data = results([party("spd", -2, -1), party("fdp", 6, -3), party("afd", 7, 8)]);

  it("berechnet bei zwei Achsen den normalen Kompass-Abstand", () => {
    const c = compare({ ratings: [{ party: "spd", econ: 1, social: 3 }], self: null }, data)!;
    expect(c.diffs[0].dist).toBeCloseTo(5); // 3-4-5-Dreieck
    expect(c.axesUsed).toEqual(["econ", "social"]);
  });

  it("gibt 100 % bei exakter Übereinstimmung und 0 % ab halber Diagonale", () => {
    expect(compare({ ratings: [{ party: "spd", econ: -2, social: -1 }], self: null }, data)!.match).toBe(100);
    expect(compare({ ratings: [{ party: "spd", econ: 8, social: 9 }], self: null }, data)!.match).toBe(0);
  });

  it("sortiert nach größter Abweichung und findet die nächste Partei zur eigenen Position", () => {
    const c = compare(
      {
        ratings: [
          { party: "spd", econ: -2, social: -1 },
          { party: "fdp", econ: 0, social: 0 },
        ],
        self: { econ: 6, social: -2 },
      },
      data
    )!;
    expect(c.diffs.map((d) => d.party)).toEqual(["fdp", "spd"]);
    expect(c.closestToSelf?.party).toBe("fdp");
  });

  it("ignoriert Parteien mit zu wenigen Crowd-Antworten", () => {
    const thin = results([party("spd", -2, -1, MIN_COMPARE_N - 1)]);
    expect(compare({ ratings: [{ party: "spd", econ: 0, social: 0 }], self: null }, thin)).toBeNull();
  });

  it("bezieht Zusatzachsen ein, bleibt aber auf der 2D-Skala vergleichbar", () => {
    const withExtra = results([
      party("spd", 0, 0, 50, {
        climate: { mean: 0, sd: 1, n: 50 },
        europe: { mean: 0, sd: 1, n: 50 },
        migration: { mean: 0, sd: 1, n: 50 },
      }),
    ]);
    // Abweichung 3 auf allen fünf Achsen → gleich wie 3 auf beiden Kernachsen
    const five = compare(
      { ratings: [{ party: "spd", econ: 3, social: 3, climate: 3, europe: 3, migration: 3 }], self: null },
      withExtra
    )!;
    const two = compare({ ratings: [{ party: "spd", econ: 3, social: 3 }], self: null }, withExtra)!;
    expect(five.axesUsed).toHaveLength(5);
    expect(five.diffs[0].dist).toBeCloseTo(two.diffs[0].dist);
    expect(five.match).toBe(two.match);
  });

  it("überspringt Zusatzachsen, die man nicht beantwortet hat", () => {
    const withExtra = results([party("spd", 0, 0, 50, { climate: { mean: 0, sd: 1, n: 50 } })]);
    const c = compare(
      { ratings: [{ party: "spd", econ: 0, social: 0, climate: null, europe: 5 }], self: null },
      withExtra
    )!;
    expect(c.axesUsed).toEqual(["econ", "social"]); // europe: keine Crowd-Daten, climate: null
  });
});

suite("describe", () => {
  it("nennt die zwei stärksten Abweichungen über der Schwelle", () => {
    expect(describe({ econ: -3, social: 0.5, climate: 2 })).toBe("weiter links und beim Klima wirtschaftsorientierter");
    expect(describe({ econ: 0.5, social: -0.2 })).toBe("");
  });
});
