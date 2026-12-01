import { NextResponse } from "next/server";
import { getDb, purgeIpHashes } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  getDb().prepare("SELECT 1").get();
  // Wird alle 30 s vom Docker-Healthcheck aufgerufen → sorgt für zeitnahes Löschen der IP-Hashes
  purgeIpHashes();
  return NextResponse.json({ ok: true });
}
