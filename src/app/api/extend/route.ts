import { NextRequest, NextResponse } from "next/server";
import { getDb, IP_HASH_TTL_MS } from "@/lib/db";
import { extendSchema } from "@/lib/schema";
import { hashToken } from "@/lib/token";
import { invalidateCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

/** Ergänzt die eigene, gerade abgeschickte Abgabe um Klima/Europa/Migration (einmalig, max. 1 h) */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON" }, { status: 400 });
  }
  const parsed = extendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ungültige Daten", issues: parsed.error.issues }, { status: 400 });
  }
  const { token, ratings, self } = parsed.data;
  const db = getDb();
  const now = Date.now();

  const sub = db
    .prepare(
      `SELECT id FROM submissions
       WHERE extend_token_hash = ? AND extended_at IS NULL AND created_at > ?`
    )
    .get(hashToken(token), now - IP_HASH_TTL_MS) as { id: number } | undefined;
  if (!sub) {
    return NextResponse.json(
      { error: "Ergänzung nicht mehr möglich (abgelaufen oder bereits ergänzt)." },
      { status: 410 }
    );
  }

  const run = db.transaction(() => {
    // Nur Parteien, die in der ursprünglichen Abgabe eingeordnet wurden, werden ergänzt
    const upd = db.prepare(
      "UPDATE ratings SET climate = ?, europe = ?, migration = ? WHERE submission_id = ? AND party_id = ?"
    );
    let updated = 0;
    for (const r of ratings) {
      updated += upd.run(r.climate ?? null, r.europe ?? null, r.migration ?? null, sub.id, r.party).changes;
    }
    db.prepare(
      `UPDATE submissions SET self_climate = ?, self_europe = ?, self_migration = ?,
              extended_at = ?, extend_token_hash = NULL
       WHERE id = ?`
    ).run(self?.climate ?? null, self?.europe ?? null, self?.migration ?? null, now, sub.id);
    return updated;
  });

  const updated = run();
  invalidateCache();
  return NextResponse.json({ ok: true, updated });
}
