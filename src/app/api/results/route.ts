import { NextRequest, NextResponse } from "next/server";
import { getResultsCached, parseFilters } from "@/lib/results";
import { resolveData } from "@/lib/demo";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const filters = parseFilters(params);
  const invert = params.get("invert") === "1";
  const { db, mode } = resolveData(params.get("echt") === "1");
  return NextResponse.json({ ...getResultsCached(filters, invert, db), mode });
}
