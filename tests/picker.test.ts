import { describe, expect, it } from "vitest";
import { stepValue, valueFromFraction } from "@/lib/picker";

describe("Zieh-Kompass", () => {
  it("bildet die Fläche auf −10…+10 ab", () => {
    expect(valueFromFraction(0)).toBe(-10);
    expect(valueFromFraction(0.5)).toBe(0);
    expect(valueFromFraction(1)).toBe(10);
  });
  it("dreht die y-Achse um (oben = konservativ = +10)", () => {
    expect(valueFromFraction(0, true)).toBe(10);
    expect(valueFromFraction(1, true)).toBe(-10);
  });
  it("rastet auf 0,5er-Schritte ein und begrenzt", () => {
    expect(valueFromFraction(0.6)).toBe(2);
    expect(valueFromFraction(0.611)).toBe(2);
    expect(valueFromFraction(0.613)).toBe(2.5);
    expect(valueFromFraction(-0.3)).toBe(-10);
    expect(valueFromFraction(1.4)).toBe(10);
    expect(Object.is(valueFromFraction(0.5, true), -0)).toBe(false);
  });
  it("Pfeiltasten: Start in der Mitte, Schritte, Grenzen", () => {
    expect(stepValue(null, 0.5)).toBe(0.5);
    expect(stepValue(3, -2)).toBe(1);
    expect(stepValue(9.5, 2)).toBe(10);
    expect(stepValue(-10, -0.5)).toBe(-10);
  });
});
