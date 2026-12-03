import type { Metadata } from "next";
import Compass, { type CompassMarker } from "@/components/Compass";
import { partyById } from "@/config/parties";
import { DEMO_UNTIL } from "@/lib/demo";
import { parseEmbedParams } from "@/lib/embed";
import { filtersQuery } from "@/lib/filters";
import { filtersLabel } from "@/lib/labels";
import { getResultsCached, getTotalSubmissionsCached, MIN_N } from "@/lib/results";

export const metadata: Metadata = { title: "Parteienlandschaft – Kompass" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Einbettbarer Crowd-Kompass. Zeigt immer nur ECHTE, geprüfte Daten (nie Beispieldaten),
 * Parteien erst ab MIN_N Antworten – auch ohne Filter.
 */
export default async function EmbedCompass({ searchParams }: Props) {
  const sp = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") params.set(k, v);
  const { filters, parties, theme } = parseEmbedParams(params);

  const data = getResultsCached(filters);
  const realTotal = getTotalSubmissionsCached();
  const markers: CompassMarker[] = data.parties
    .filter((r) => r.econ != null && r.social != null && r.n >= MIN_N && (!parties || parties.includes(r.party)))
    .map((r) => {
      const p = partyById(r.party)!;
      return { id: r.party, label: p.short, color: p.color, econ: r.econ!, social: r.social!, n: r.n };
    });

  const filtered = Object.keys(filters).length > 0;
  const q = filtersQuery(filters);
  const date = new Date().toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div data-theme={theme ?? undefined} className="flex min-h-screen flex-col bg-background p-3 text-foreground">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-sm font-semibold sm:text-base">
          Wie die Teilnehmenden die Parteien sehen
          {filtered && <span className="font-normal text-muted"> · {filtersLabel(filters)}</span>}
        </h1>
        <a href="/" target="_blank" rel="noopener" className="shrink-0 text-xs font-bold tracking-tight">
          Parteien<span className="text-accent">landschaft</span>
        </a>
      </div>

      <div className="relative mt-2 flex-1">
        {markers.length > 0 ? (
          <Compass markers={markers} />
        ) : (
          <div className="flex aspect-square flex-col items-center justify-center rounded-xl border border-border text-center text-sm text-muted">
            <p>Noch zu wenige Daten{filtered ? " für diese Auswahl" : ""}.</p>
            <a href="/umfrage" target="_blank" rel="noopener" className="btn-primary mt-3">
              Jetzt mitmachen
            </a>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted">
        <span>
          {data.total.toLocaleString("de-DE")} {data.total === 1 ? "Teilnahme" : "Teilnahmen"} · nicht repräsentativ
          · Stand {date}
          {realTotal < DEMO_UNTIL && " · vorläufig"}
        </span>
        <span className="flex gap-3">
          <a href={`/ergebnisse${q ? `?${q}&echt=1` : "?echt=1"}`} target="_blank" rel="noopener" className="underline">
            Details
          </a>
          <a href="/umfrage" target="_blank" rel="noopener" className="font-semibold text-accent underline">
            Selbst einordnen →
          </a>
        </span>
      </div>
    </div>
  );
}
