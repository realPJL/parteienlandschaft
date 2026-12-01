import { NextRequest, NextResponse } from "next/server";
import { getResults, parseFilters } from "@/lib/results";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const filters = parseFilters(req.nextUrl.searchParams);
  return NextResponse.json(getResults(filters));
}
