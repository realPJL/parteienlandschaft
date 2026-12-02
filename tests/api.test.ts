import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as submit } from "@/app/api/submit/route";
import { POST as extend } from "@/app/api/extend/route";
import { GET as health } from "@/app/api/health/route";
import { getDb } from "@/lib/db";
import { getResults, getTotalSubmissions } from "@/lib/results";
import { FLAG } from "@/lib/plausibility";
import { issueTicket } from "@/lib/ticket";
import { clearDb } from "./helpers";

beforeEach(clearDb);

let ipCounter = 0;
const req = (url: string, body: unknown, ip = `10.0.0.${++ipCounter}`) =>
  new NextRequest(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const valid = {
  ratings: [
    { party: "spd", econ: -2, social: -1 },
    { party: "fdp", econ: 6, social: -3 },
  ],
  self: { econ: -1, social: -2 },
  profile: { age_group: "25-34", interest: 4 },
};

describe("/api/submit", () => {
  it("speichert eine gültige Abgabe und liefert ein Token, nur dessen Hash landet in der DB", async () => {
    const res = await submit(req("/api/submit", valid));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.token).toMatch(/^[0-9a-f]{64}$/);
    const row = getDb().prepare("SELECT extend_token_hash, age_group FROM submissions").get() as Record<string, string>;
    expect(row.age_group).toBe("25-34");
    expect(row.extend_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.extend_token_hash).not.toBe(body.token);
  });

  it.each([
    ["kaputtes JSON", "{nope"],
    ["unbekannte Partei", { ...valid, ratings: [{ party: "xyz", econ: 0, social: 0 }] }],
    ["Wert außerhalb der Skala", { ...valid, ratings: [{ party: "spd", econ: 11, social: 0 }] }],
    ["doppelte Partei", { ...valid, ratings: [valid.ratings[0], valid.ratings[0]] }],
    ["keine Partei", { ...valid, ratings: [] }],
    ["Honeypot ausgefüllt", { ...valid, website: "spam" }],
    ["ungültiges Bundesland", { ...valid, profile: { state: "Atlantis" } }],
  ])("lehnt ab: %s", async (_, body) => {
    expect((await submit(req("/api/submit", body))).status).toBe(400);
  });

  it("begrenzt auf 3 Abgaben pro Stunde und IP – gefälschtes X-Forwarded-For hilft nicht", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = req("/api/submit", valid, "1.2.3.4");
      r.headers.set("x-forwarded-for", `6.6.6.${i}`);
      codes.push((await submit(r)).status);
    }
    expect(codes).toEqual([200, 200, 200, 429]);
    expect((await submit(req("/api/submit", valid, "5.6.7.8"))).status).toBe(200);
  });
});

describe("Plausibilitätsprüfung beim Absenden", () => {
  const five = {
    ...valid,
    ratings: [
      { party: "spd", econ: -2, social: -1 },
      { party: "cdu", econ: 4, social: 3 },
      { party: "gruene", econ: -3, social: -6 },
      { party: "afd", econ: 6, social: 8.5 },
      { party: "fdp", econ: 7, social: -3 },
    ],
  };
  const oldTicket = () => issueTicket(Date.now() - 10 * 60_000);
  const flags = () => (getDb().prepare("SELECT flags FROM submissions ORDER BY id").all() as { flags: number }[]).map((r) => r.flags);

  it("normale Abgabe mit Ticket zählt, ohne Ticket wird sie markiert und nirgends mitgezählt", async () => {
    expect((await submit(req("/api/submit", { ...valid, ticket: oldTicket() }))).status).toBe(200);
    expect((await submit(req("/api/submit", valid))).status).toBe(200); // gleiche Antwort für Bots
    expect(flags()).toEqual([0, FLAG.NO_TICKET]);
    expect(getTotalSubmissions()).toBe(1);
    expect(getResults({}).parties.find((p) => p.party === "spd")!.n).toBe(1);
    const dur = getDb().prepare("SELECT duration_ms FROM submissions ORDER BY id LIMIT 1").get() as { duration_ms: number };
    expect(dur.duration_ms).toBeGreaterThanOrEqual(10 * 60_000);
  });

  it("zu schnell und doppelt", async () => {
    await submit(req("/api/submit", { ...five, ticket: issueTicket(Date.now() - 2_000) }));
    await submit(req("/api/submit", { ...five, ticket: oldTicket() }));
    expect(flags()).toEqual([FLAG.FAST, FLAG.DUPLICATE]);
    expect(getTotalSubmissions()).toBe(0);
  });

  it("markierte Abgaben zählen beim Rate-Limit trotzdem mit", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 4; i++) codes.push((await submit(req("/api/submit", valid, "9.9.9.9"))).status);
    expect(codes).toEqual([200, 200, 200, 429]);
  });
});

describe("/api/extend", () => {
  async function submitAndGetToken() {
    return (await (await submit(req("/api/submit", valid))).json()).token as string;
  }

  it("ergänzt nur Parteien der eigenen Abgabe und genau einmal", async () => {
    const token = await submitAndGetToken();
    const res = await extend(
      req("/api/extend", {
        token,
        ratings: [
          { party: "spd", climate: -3, europe: -5, migration: null },
          { party: "afd", climate: 9 }, // nicht in der Abgabe → wird ignoriert
        ],
        self: { climate: -6, europe: null, migration: 1 },
      })
    );
    expect(res.status).toBe(200);
    expect((await res.json()).updated).toBe(1);

    const db = getDb();
    expect(db.prepare("SELECT party_id, climate, europe, migration FROM ratings ORDER BY party_id").all()).toEqual([
      { party_id: "fdp", climate: null, europe: null, migration: null },
      { party_id: "spd", climate: -3, europe: -5, migration: null },
    ]);
    expect(db.prepare("SELECT self_climate, extend_token_hash FROM submissions").get()).toEqual({
      self_climate: -6,
      extend_token_hash: null,
    });

    // Zweiter Versuch mit demselben Token
    expect((await extend(req("/api/extend", { token, ratings: [] }))).status).toBe(410);
  });

  it("lehnt unbekannte, kaputte und abgelaufene Tokens ab", async () => {
    expect((await extend(req("/api/extend", { token: "a".repeat(64), ratings: [] }))).status).toBe(410);
    expect((await extend(req("/api/extend", { token: "kurz", ratings: [] }))).status).toBe(400);

    const token = await submitAndGetToken();
    getDb().prepare("UPDATE submissions SET created_at = created_at - 3700000").run();
    expect((await extend(req("/api/extend", { token, ratings: [] }))).status).toBe(410);
  });
});

describe("/api/health", () => {
  it("löscht IP-Hashes und Tokens, die älter als eine Stunde sind", async () => {
    await submit(req("/api/submit", valid));
    await submit(req("/api/submit", valid));
    const db = getDb();
    db.prepare("UPDATE submissions SET created_at = created_at - 3700000 WHERE id = (SELECT MIN(id) FROM submissions)").run();

    expect((await health()).status).toBe(200);
    expect(
      db.prepare("SELECT ip_hash IS NULL AS ip, extend_token_hash IS NULL AS tok FROM submissions ORDER BY id").all()
    ).toEqual([
      { ip: 1, tok: 1 },
      { ip: 0, tok: 0 },
    ]);
  });
});
