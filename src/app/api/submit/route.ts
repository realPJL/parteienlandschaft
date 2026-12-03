import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb, IP_HASH_TTL_MS, purgeIpHashes } from "@/lib/db";
import { submissionSchema } from "@/lib/schema";
import { hashToken, newToken } from "@/lib/token";
import { RATE_LIMIT } from "@/lib/limits";
import { checkPlausibility, DUPLICATE_WINDOW_MS, fingerprint } from "@/lib/plausibility";
import { ticketAge } from "@/lib/ticket";
import { invalidateCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

const SALT = process.env.IP_SALT ?? "parteienlandschaft-dev-salt";

function ipHash(req: NextRequest) {
  // X-Real-IP wird von nginx gesetzt (nicht vom Client fälschbar). Fallback: letzter
  // Eintrag in X-Forwarded-For = der, den der nächste Proxy angehängt hat.
  const ip =
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
    "unknown";
  return crypto.createHash("sha256").update(SALT + ip).digest("hex").slice(0, 32);
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON" }, { status: 400 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ungültige Daten", issues: parsed.error.issues }, { status: 400 });
  }
  const data = parsed.data;
  const db = getDb();
  const hash = ipHash(req);
  const now = Date.now();

  purgeIpHashes(now);

  const recent = (
    db.prepare("SELECT COUNT(*) AS c FROM submissions WHERE ip_hash = ? AND created_at > ?").get(hash, now - IP_HASH_TTL_MS) as {
      c: number;
    }
  ).c;
  if (recent >= RATE_LIMIT) {
    return NextResponse.json({ error: "Zu viele Abgaben – bitte später nochmal versuchen." }, { status: 429 });
  }

  // Plausibilitätsprüfung: Auffällige Abgaben werden markiert und nirgends mitgezählt.
  // Die Antwort bleibt dieselbe (kein Hinweis für Bots).
  const durationMs = ticketAge(data.ticket, now);
  const fp = fingerprint(data.ratings);
  const duplicate = !!db
    .prepare("SELECT 1 FROM submissions WHERE fingerprint = ? AND created_at > ? LIMIT 1")
    .get(fp, now - DUPLICATE_WINDOW_MS);
  const flags = checkPlausibility(data.ratings, durationMs, duplicate);

  // Erlaubt, die Abgabe innerhalb einer Stunde einmalig um die Zusatzachsen zu ergänzen
  const token = newToken();
  const insert = db.transaction(() => {
    const p = data.profile;
    const res = db
      .prepare(
        `INSERT INTO submissions (created_at, self_econ, self_social, age_group, state, area, gender, last_vote, interest,
                                  ip_hash, extend_token_hash, flags, duration_ms, fingerprint)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        now,
        data.self?.econ ?? null,
        data.self?.social ?? null,
        p.age_group ?? null,
        p.state ?? null,
        p.area ?? null,
        p.gender ?? null,
        p.last_vote ?? null,
        p.interest ?? null,
        hash,
        hashToken(token),
        flags,
        durationMs,
        fp
      );
    const id = Number(res.lastInsertRowid);
    const stmt = db.prepare("INSERT INTO ratings (submission_id, party_id, econ, social) VALUES (?, ?, ?, ?)");
    for (const r of data.ratings) stmt.run(id, r.party, r.econ, r.social);
    return id;
  });

  const id = insert();
  invalidateCache();
  return NextResponse.json({ ok: true, id, token });
}
