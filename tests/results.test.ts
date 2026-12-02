import { beforeEach, describe, expect, it } from "vitest";
import { getResults, MIN_N } from "@/lib/results";
import { clearDb, insert } from "./helpers";

beforeEach(clearDb);

const spd = (econ: number, social: number, extra: { climate?: number } = {}) => ({ spd: { econ, social, ...extra } });

describe("getResults", () => {
  it("berechnet Mittelwert, Streuung und Anzahl", () => {
    insert({ ratings: spd(-2, 0) });
    insert({ ratings: spd(-4, 2) });
    const r = getResults({}).parties.find((p) => p.party === "spd")!;
    expect(r).toMatchObject({ n: 2, econ: -3, social: 1, sdEcon: 1, sdSocial: 1 });
  });

  it("'alle außer' ist genau das Komplement – auch bei fehlenden Angaben", () => {
    insert({ profile: { gender: "w", area: "land" }, ratings: spd(0, 0) });
    insert({ profile: { gender: "w", area: "grossstadt" }, ratings: spd(0, 0) });
    insert({ profile: { gender: "m" }, ratings: spd(0, 0) });
    insert({ profile: {}, ratings: spd(0, 0) }); // keine Angaben
    for (const f of [{ gender: "w" }, { gender: "w", area: "land" }, { quadrant: "lp" }]) {
      const a = getResults(f).total;
      const b = getResults(f, true).total;
      expect(a + b).toBe(4);
    }
  });

  it(`blendet bei aktivem Filter Parteien mit weniger als ${MIN_N} Antworten aus`, () => {
    for (let i = 0; i < MIN_N - 1; i++) insert({ profile: { gender: "d" }, ratings: spd(1, 1) });
    const filtered = getResults({ gender: "d" }).parties.find((p) => p.party === "spd")!;
    expect(filtered).toMatchObject({ hidden: true, econ: null, points: [] });
    // ohne Filter wird angezeigt
    expect(getResults({}).parties.find((p) => p.party === "spd")!.econ).toBe(1);
  });

  it("liefert Statistiken für Zusatzachsen nur aus beantworteten Werten", () => {
    insert({ ratings: spd(0, 0, { climate: -4 }) });
    insert({ ratings: spd(0, 0, { climate: -2 }) });
    insert({ ratings: spd(0, 0) }); // Zusatzfragen nicht beantwortet
    const r = getResults({}).parties.find((p) => p.party === "spd")!;
    expect(r.n).toBe(3);
    expect(r.extra.climate).toMatchObject({ mean: -3, n: 2 });
    expect(r.extra.europe).toBeNull();
  });
});
