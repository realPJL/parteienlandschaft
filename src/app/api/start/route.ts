import { NextResponse } from "next/server";
import { issueTicket } from "@/lib/ticket";

export const dynamic = "force-dynamic";

/** Start-Ticket für die Umfrage (zur Messung der Ausfülldauer) */
export function GET() {
  return NextResponse.json({ ticket: issueTicket() }, { headers: { "Cache-Control": "no-store" } });
}
