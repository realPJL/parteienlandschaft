import { NextRequest, NextResponse } from "next/server";
import { getResults, parseFilters } from "@/lib/results";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  const invert = req.nextUrl.searchParams.get("invert") === "1";
  return NextResponse.json(getResults(filters, invert));
}
