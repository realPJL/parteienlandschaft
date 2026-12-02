import { beforeEach, describe, expect, it } from "vitest";
import { computeSelfImage } from "@/lib/selfimage";
import { MIN_N } from "@/lib/results";
import { clearDb, gauss, insert, rng } from "./helpers";

beforeEach(clearDb);

const VOTES = ["spd", "cdu", "gruene", "afd"];

/** Rauschen um feste Mittelpunkte; optional sehen die eigenen Wählenden ihre Partei verschoben */
function seed(n: number, s: number, shift?: { party: string; econ: number }) {
  const r = rng(s);
  for (let i = 0; i < n; i++) {
    const vote = VOTES[i % VOTES.length];
    const ratings: Record<string, { econ: number; social: number }> = {};
    for (const party of ["spd", "cdu", "afd"]) {
      const v = { econ: gauss(r, 2) + (party === "afd" ? 5 : 0), social: gauss(r, 2) };
      if (shift && party === shift.party && vote === party) v.econ += shift.econ;
      ratings[party] = v;
    }
    insert({ profile: { last_vote: vote }, ratings, self: [gauss(r, 2), gauss(r, 2)] });
  }
}

const get = (party: string) => computeSelfImage().parties.find((p) => p.party === party)!;

describe("Eigenbild und Fremdbild", () => {
  it("trennt Wählende der Partei von allen anderen", () => {
    insert({ profile: { last_vote: "spd" }, ratings: { spd: { econ: -4, social: 0 } } });
    insert({ profile: { last_vote: "cdu" }, ratings: { spd: { econ: 2, social: 0 } } });
    insert({ ratings: { spd: { econ: 4, social: 0 } } }); // ohne Angabe zählt zum Fremdbild
    const r = computeSelfImage().parties.find((p) => p.party === "spd")!;
    expect(r.nOwn).toBe(1);
    // unter MIN_N → keine Mittelwerte, kein Test
    expect(r.own.econ).toBeUndefined();
    expect(r.axes).toEqual([]);
  });

  it(`zeigt Mittelwerte ab ${MIN_N} Wählenden`, () => {
    for (let i = 0; i < MIN_N; i++) insert({ profile: { last_vote: "spd" }, ratings: { spd: { econ: -4, social: 1 } } });
    for (let i = 0; i < MIN_N; i++) insert({ profile: { last_vote: "cdu" }, ratings: { spd: { econ: 2, social: -1 } } });
    const r = get("spd");
    expect(r.own.econ!.mean).toBeCloseTo(-4);
    expect(r.rest.econ!.mean).toBeCloseTo(2);
    expect(r.rest.social!.mean).toBeCloseTo(-1);
    expect(r.voters).toBeNull(); // keine Selbsteinschätzung angegeben
  });

  it("meldet bei reinem Zufall keinen deutlichen Unterschied", () => {
    for (const s of [1, 2, 3]) {
      clearDb();
      seed(800, s);
      const { parties } = computeSelfImage();
      expect(parties.flatMap((p) => p.axes).filter((a) => a.significant)).toEqual([]);
    }
  });

  it("findet einen eingebauten Unterschied", () => {
    seed(800, 7, { party: "afd", econ: -3 });
    const r = get("afd");
    const sig = r.axes.filter((a) => a.significant);
    expect(sig).toHaveLength(1);
    expect(sig[0].axis).toBe("econ");
    expect(sig[0].diff).toBeLessThan(-2);
    expect(r.voters).not.toBeNull();
    // Wählende sitzen um 0 → Eigenbild (weiter Richtung Mitte) liegt näher an ihnen
    expect(r.toVoters!.own).toBeLessThan(r.toVoters!.rest);
    expect(get("spd").axes.some((a) => a.significant)).toBe(false);
  });
});
