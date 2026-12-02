import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as results } from "@/app/api/results/route";
import { GET as insights } from "@/app/api/insights/route";
import Database from "better-sqlite3";
import { createSchema, getDb } from "@/lib/db";
import { DEMO_SIZE, DEMO_UNTIL, generateFakeSubmissions, getDemoDb, resolveData, rng } from "@/lib/demo";
import { getTotalSubmissions } from "@/lib/results";
import type { InsightsResponse, ResultsResponse } from "@/lib/filters";
import { clearDb, insert } from "./helpers";

beforeEach(clearDb);

const get = async (url: string) =>
  (await results(new NextRequest(`http://localhost${url}`))).json() as Promise<ResultsResponse>;

describe("Beispieldaten", () => {
  it("liegen nur im Arbeitsspeicher, nie in der echten Datenbank", () => {
    const demo = getDemoDb();
    expect(demo).not.toBe(getDb());
    expect(getTotalSubmissions(demo)).toBe(DEMO_SIZE);
    expect(getTotalSubmissions()).toBe(0);
  });

  it("werden unter der Schwelle standardmäßig gezeigt, mit echt=1 die echten Daten", async () => {
    insert({ ratings: { spd: { econ: 1, social: 1 } } });
    const demo = await get("/api/results");
    expect(demo.mode).toEqual({ demo: true, realTotal: 1, until: DEMO_UNTIL });
    expect(demo.total).toBe(DEMO_SIZE);

    const real = await get("/api/results?echt=1");
    expect(real.mode!.demo).toBe(false);
    expect(real.total).toBe(1);

    const ins = (await (await insights(new NextRequest("http://localhost/api/insights"))).json()) as InsightsResponse;
    expect(ins.mode!.demo).toBe(true);
  });

  it(`verschwinden ab ${DEMO_UNTIL} echten Teilnahmen automatisch`, async () => {
    for (let i = 0; i < DEMO_UNTIL; i++) insert({ ratings: { spd: { econ: 1, social: 1 } } });
    expect(resolveData(false).mode.demo).toBe(false);
    expect(resolveData(false).db).toBe(getDb());
    const r = await get("/api/results");
    expect(r.mode!.demo).toBe(false);
    expect(r.total).toBe(DEMO_UNTIL);
  });

  it("sind bei jedem Start gleich (fester Zufalls-Seed)", () => {
    const make = () => {
      const db = new Database(":memory:");
      createSchema(db);
      generateFakeSubmissions(db, 50, rng(7));
      return db.prepare("SELECT party_id, econ, social, climate FROM ratings ORDER BY rowid").all();
    };
    expect(make()).toEqual(make());
  });
});
