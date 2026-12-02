import { describe, expect, it } from "vitest";
import { directionWord, filtersLabel, groupLabel } from "@/lib/labels";

describe("directionWord", () => {
  it("nutzt Komparative bei Wechsel der Seite oder größerer Entfernung", () => {
    expect(directionWord("econ", -3, 1)).toBe("weiter links");
    expect(directionWord("econ", 8, 6)).toBe("weiter rechts");
    expect(directionWord("social", -4, -2)).toBe("progressiver");
  });

  it("sagt 'weniger …', wenn die Gruppe auf derselben Seite näher an der Mitte liegt", () => {
    expect(directionWord("econ", 4, 7)).toBe("weniger rechts");
    expect(directionWord("social", -2, -6)).toBe("weniger progressiv");
  });

  it("stellt bei Zusatzthemen das Thema voran", () => {
    expect(directionWord("migration", -5, -2)).toBe("bei Migration offener");
    expect(directionWord("climate", 2, -1)).toBe("beim Klima wirtschaftsorientierter");
  });
});

describe("Gruppenbezeichnungen", () => {
  it("bildet grammatisch passende Gruppennamen", () => {
    expect(groupLabel("last_vote", "gruene")).toBe("Grünen-Wählende");
    expect(groupLabel("last_vote", "nichtwahl")).toBe("Nichtwählende");
    expect(groupLabel("age_group", "18-24")).toBe("18- bis 24-Jährige");
    expect(groupLabel("state", "Bayern")).toBe("Teilnehmende aus Bayern");
  });

  it("beschreibt Filtersätze", () => {
    expect(filtersLabel({})).toBe("Alle");
    expect(filtersLabel({ gender: "w" })).toBe("Frauen");
    expect(filtersLabel({ gender: "w", area: "land" })).toBe("Wohnort: Ländlich · Geschlecht: weiblich");
  });
});
