import { describe, expect, it } from "vitest";
import { sanitizeUrl } from "@/lib/analytics";

describe("Statistik: URL-Bereinigung", () => {
  it("entfernt die Einordnungen aus geteilten Kompass-Links", () => {
    expect(sanitizeUrl("/sicht/1sqtvgie8yewB6casqpk6__im__dehg")).toBe("/sicht/[code]");
    expect(sanitizeUrl("https://parteien.realpjl.dev/sicht/1abc?x=1")).toBe("https://parteien.realpjl.dev/sicht/[code]?x=1");
  });
  it("lässt andere Adressen unverändert", () => {
    for (const u of ["/", "/ergebnisse", "/teilen/78", "https://reddit.com/r/de/sicht/x", ""]) {
      expect(sanitizeUrl(u)).toBe(u);
    }
  });
  it("funktioniert auch als eingebetteter Quelltext (wie im Analytics-Skript)", () => {
    const fn = new Function(`return (${sanitizeUrl.toString()})`)() as (u: string) => string;
    expect(fn("/sicht/1abc")).toBe("/sicht/[code]");
  });
});
