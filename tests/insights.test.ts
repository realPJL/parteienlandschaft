import { beforeEach, describe, expect, it } from "vitest";
import { computeInsights, INSIGHT_MIN_N } from "@/lib/insights";
import { clearDb, gauss, insert, rng } from "./helpers";

beforeEach(clearDb);

const VOTES = ["spd", "cdu", "gruene", "fdp", "afd", "linke"];

/** n Abgaben mit reinem Rauschen; optional ein eingebauter Effekt für eine Gruppe */
function seed(n: number, seedValue: number, effect?: { vote: string; party: string; axis: "social" | "migration"; shift: number }) {
  const r = rng(seedValue);
  for (let i = 0; i < n; i++) {
    const vote = VOTES[i % VOTES.length];
    const ratings: Record<string, { econ: number; social: number; migration: number }> = {};
    for (const party of ["spd", "cdu", "gruene"]) {
      const v = { econ: gauss(r, 2), social: gauss(r, 2), migration: gauss(r, 2) };
      if (effect && vote === effect.vote && party === effect.party) v[effect.axis] += effect.shift;
      ratings[party] = v;
    }
    // Geschlecht unabhängig von der Wahl verteilen (sonst wäre es mit der Wahl verknüpft = echter Effekt)
    insert({ profile: { last_vote: vote, gender: r() < 0.5 ? "w" : "m" }, ratings });
  }
}

describe("Auffälligkeiten", () => {
  it("findet bei reinem Zufall nichts (keine Fehlalarme dank Bonferroni)", () => {
    for (const s of [1, 2, 3]) {
      clearDb();
      seed(600, s);
      expect(computeInsights().insights).toEqual([]);
    }
  });

  it("findet einen eingebauten Effekt und beschreibt ihn richtig", () => {
    seed(600, 42, { vote: "afd", party: "gruene", axis: "social", shift: -3 });
    const { insights } = computeInsights();
    expect(insights).toHaveLength(1);
    expect(insights[0]).toMatchObject({ dim: "last_vote", value: "afd", party: "gruene", own: false });
    expect(insights[0].axes[0].axis).toBe("social");
    expect(insights[0].axes[0].diff).toBeLessThan(-2);
  });

  it("findet Effekte auch auf Zusatzachsen", () => {
    seed(600, 7, { vote: "fdp", party: "spd", axis: "migration", shift: 3 });
    const { insights } = computeInsights();
    expect(insights.map((i) => [i.value, i.party, i.axes[0].axis])).toEqual([["fdp", "spd", "migration"]]);
  });

  it(`prüft Gruppen unter ${INSIGHT_MIN_N} Antworten gar nicht erst`, () => {
    // Riesiger Effekt, aber nur 12 AfD-Wählende
    const r = rng(5);
    for (let i = 0; i < 200; i++) {
      const vote = i < 12 ? "afd" : "spd";
      insert({
        profile: { last_vote: vote },
        ratings: { gruene: { econ: gauss(r, 1), social: gauss(r, 1) + (vote === "afd" ? -8 : 0) } },
      });
    }
    expect(computeInsights().insights).toEqual([]);
  });

  it("ignoriert winzige Unterschiede unter 1 Punkt, selbst wenn sie signifikant sind", () => {
    seed(3000, 11, { vote: "afd", party: "gruene", axis: "social", shift: -0.7 });
    expect(computeInsights().insights).toEqual([]);
  });
});
