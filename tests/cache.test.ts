import { beforeEach, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { NextRequest } from "next/server";
import { CACHE_MAX_ENTRIES, CACHE_MAX_MS, CACHE_MIN_MS, cached, clearCache, invalidateCache } from "@/lib/cache";
import { getResultsCached } from "@/lib/results";
import { POST as submit } from "@/app/api/submit/route";
import { GET as results } from "@/app/api/results/route";
import { issueTicket } from "@/lib/ticket";
import type { ResultsResponse } from "@/lib/filters";
import { clearDb, insert } from "./helpers";

beforeEach(clearDb);

const db = new Database(":memory:");

/** Zählt, wie oft wirklich neu berechnet wird */
function counter() {
  let n = 0;
  return { compute: () => ++n, get calls() { return n; } };
}

describe("cached", () => {
  it("rechnet innerhalb der Gültigkeit nicht neu, danach schon", () => {
    const c = counter();
    expect(cached(db, "k", c.compute, 0)).toBe(1);
    expect(cached(db, "k", c.compute, CACHE_MAX_MS - 1)).toBe(1);
    expect(cached(db, "k", c.compute, CACHE_MAX_MS)).toBe(2);
    expect(c.calls).toBe(2);
  });

  it("trennt nach Schlüssel und Datenbank", () => {
    const c = counter();
    cached(db, "a", c.compute, 0);
    cached(db, "b", c.compute, 0);
    cached(new Database(":memory:"), "a", c.compute, 0);
    expect(c.calls).toBe(3);
  });

  it("nach einer neuen Abgabe: neu berechnen, aber nicht öfter als alle CACHE_MIN_MS", () => {
    const c = counter();
    cached(db, "k", c.compute, 0);
    invalidateCache();
    expect(cached(db, "k", c.compute, CACHE_MIN_MS - 1)).toBe(1);
    expect(cached(db, "k", c.compute, CACHE_MIN_MS)).toBe(2);
    // ohne neue Abgabe bleibt der neue Wert wieder bis CACHE_MAX_MS gültig
    expect(cached(db, "k", c.compute, CACHE_MIN_MS + CACHE_MAX_MS - 1)).toBe(2);
  });

  it("hält höchstens CACHE_MAX_ENTRIES Einträge und wirft die ältesten raus", () => {
    const c = counter();
    for (let i = 0; i <= CACHE_MAX_ENTRIES; i++) cached(db, `k${i}`, c.compute, 0);
    const before = c.calls;
    cached(db, `k${CACHE_MAX_ENTRIES}`, c.compute, 0); // neuester: noch da
    expect(c.calls).toBe(before);
    cached(db, "k0", c.compute, 0); // ältester: verdrängt
    expect(c.calls).toBe(before + 1);
    clearCache();
  });
});

describe("Ergebnisse mit Cache", () => {
  const get = async (url: string) =>
    (await results(new NextRequest(`http://localhost${url}`))).json() as Promise<ResultsResponse>;

  it("liefert zwischengespeicherte Ergebnisse, bis eine Abgabe über die API kommt", async () => {
    insert({ ratings: { spd: { econ: 1, social: 1 } } });
    expect(getResultsCached({}).total).toBe(1);
    insert({ ratings: { spd: { econ: 1, social: 1 } } }); // direkt in die DB, ohne Invalidierung
    expect(getResultsCached({}).total).toBe(1);
    expect((await get("/api/results?echt=1")).total).toBe(1);
  });

  it("unterscheidet Filter und „alle anderen“", () => {
    insert({ profile: { gender: "w" }, ratings: { spd: { econ: 1, social: 1 } } });
    insert({ profile: { gender: "m" }, ratings: { spd: { econ: 1, social: 1 } } });
    insert({ profile: { gender: "m" }, ratings: { spd: { econ: 1, social: 1 } } });
    expect(getResultsCached({}).total).toBe(3);
    expect(getResultsCached({ gender: "m" }).total).toBe(2);
    expect(getResultsCached({ gender: "m" }, true).total).toBe(1);
  });

  it("eine neue Abgabe über /api/submit macht den Cache ungültig", async () => {
    // Probe-Eintrag mit festem Zeitstempel, damit der Mindestabstand prüfbar ist
    cached(db, "probe", () => "alt", 0);
    const res = await submit(
      new NextRequest("http://localhost/api/submit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.9.9.9" },
        body: JSON.stringify({
          ticket: issueTicket(Date.now() - 10 * 60_000),
          ratings: [{ party: "spd", econ: -2, social: -1 }],
          profile: {},
        }),
      })
    );
    expect(res.status).toBe(200);
    expect(cached(db, "probe", () => "neu", CACHE_MIN_MS)).toBe("neu");
  });
});
