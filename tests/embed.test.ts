import { describe, expect, it } from "vitest";
import { parseEmbedParams } from "@/lib/embed";

const p = (q: string) => parseEmbedParams(new URLSearchParams(q));

describe("Einbettungs-Parameter", () => {
  it("ohne Parameter: alle Parteien, kein Filter, automatisches Farbschema", () => {
    expect(p("")).toEqual({ filters: {}, parties: null, theme: null });
  });
  it("übernimmt nur gültige Parteien, ohne Doppelte", () => {
    expect(p("parteien=cdu,spd,xyz,spd, afd").parties).toEqual(["cdu", "spd", "afd"]);
    expect(p("parteien=xyz").parties).toBeNull();
  });
  it("übernimmt nur gültige Filter und Farbschemata", () => {
    expect(p("last_vote=spd&age_group=quatsch&quadrant=lp").filters).toEqual({ last_vote: "spd", quadrant: "lp" });
    expect(p("theme=dark").theme).toBe("dark");
    expect(p("theme=pink").theme).toBeNull();
  });
});
