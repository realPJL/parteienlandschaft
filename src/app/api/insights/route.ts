import { NextResponse } from "next/server";
import { getInsights } from "@/lib/insights";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(getInsights());
}
