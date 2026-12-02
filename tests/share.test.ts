import { describe, expect, it } from "vitest";
import { parseScore } from "@/app/(site)/teilen/[score]/score";

describe("parseScore (Teilen-Link)", () => {
  it("akzeptiert ganze Zahlen von 0 bis 100", () => {
    expect(parseScore("0")).toBe(0);
    expect(parseScore("78")).toBe(78);
    expect(parseScore("100")).toBe(100);
  });
  it.each(["101", "-5", "7.5", "abc", "", "1e2", "0078"])("lehnt %j ab", (raw) => {
    expect(parseScore(raw)).toBeNull();
  });
});
