import { NextRequest, NextResponse } from "next/server";
import { getInsights } from "@/lib/insights";
import { resolveData } from "@/lib/demo";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const { db, mode } = resolveData(req.nextUrl.searchParams.get("echt") === "1");
  return NextResponse.json({ ...getInsights(db), mode });
}
