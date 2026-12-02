"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DataMode } from "@/lib/filters";

/** URL-Parameter, mit dem man trotz Vorschau die echten Daten sieht */
export const REAL_PARAM = "echt";

/** Fortschritt bis zu den ersten echten Ergebnissen */
export function Progress({ total, until }: { total: number; until: number }) {
  const pct = Math.min(100, (total / until) * 100);
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-border">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-sm">
        <b className="tabular-nums">
          {total.toLocaleString("de-DE")} von {until.toLocaleString("de-DE")}
        </b>{" "}
        Teilnahmen bis zu den ersten echten Ergebnissen
      </p>
    </div>
  );
}

/** Hinweis + Umschalter, solange es weniger als `until` echte Teilnahmen gibt */
export default function DemoBanner({ mode }: { mode: DataMode | undefined }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (!mode || mode.realTotal >= mode.until) return null;

  function toggle() {
    const q = new URLSearchParams(params.toString());
    if (mode!.demo) q.set(REAL_PARAM, "1");
    else q.delete(REAL_PARAM);
    router.replace(`${pathname}${q.size ? `?${q}` : ""}`, { scroll: false });
    router.refresh();
  }

  return (
    <div
      className={`rounded-2xl border-2 p-4 sm:p-5 ${mode.demo ? "border-dashed border-accent bg-accent/5" : "border-border"}`}
      role="status"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          {mode.demo ? (
            <>
              <p className="font-semibold">Vorschau mit erfundenen Beispieldaten</p>
              <p className="mt-1 text-sm text-muted">
                Noch gibt es zu wenige echte Teilnahmen. Damit du siehst, wie es später aussieht, zeigt diese Seite
                bis dahin <b>ausgedachte Antworten</b>. Sie stammen von keinem echten Menschen, werden nicht
                gespeichert und verschwinden automatisch.{" "}
                <Link href="/methodik#beispieldaten" className="text-accent underline">
                  Wie werden sie erzeugt?
                </Link>
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">Echte Daten – aber noch sehr wenige</p>
              <p className="mt-1 text-sm text-muted">
                Bei so wenigen Teilnahmen sind die Ergebnisse noch kaum aussagekräftig.
              </p>
            </>
          )}
        </div>
        <button onClick={toggle} className="btn-ghost shrink-0 text-sm">
          {mode.demo ? `Echte Daten ansehen (${mode.realTotal.toLocaleString("de-DE")})` : "Beispieldaten ansehen"}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-60 flex-1">
          <Progress total={mode.realTotal} until={mode.until} />
        </div>
        <Link href="/umfrage" className="btn-primary text-sm">
          Mitmachen
        </Link>
      </div>
    </div>
  );
}
