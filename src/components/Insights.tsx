"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { partyById } from "@/config/parties";
import { directionWord, fmt1, groupLabel } from "@/lib/labels";
import type { Insight, InsightsResponse } from "@/lib/filters";

function Sentence({ i }: { i: Insight }) {
  const p = partyById(i.party)!;
  const dirs = i.axes.map((d) => `${directionWord(d.axis, d.group, d.rest)} (${fmt1(Math.abs(d.diff))})`);
  return (
    <>
      <b>{groupLabel(i.dim, i.value)}</b> sehen {i.own ? <b>ihre eigene Partei</b> : <b>{p.acc}</b>} {dirs.join(" und ")}{" "}
      als alle anderen.
    </>
  );
}

export default function Insights({ real = false }: { real?: boolean }) {
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [all, setAll] = useState(false);

  useEffect(() => {
    fetch(real ? "/api/insights?echt=1" : "/api/insights")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => {});
  }, [real]);

  if (!data) return null;
  const list = all ? data.insights : data.insights.slice(0, 5);

  return (
    <section className="card">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        Auffälligkeiten
        {data.mode?.demo && (
          <span className="rounded-full border border-dashed border-accent px-2 py-0.5 text-xs font-medium text-accent">
            Beispieldaten
          </span>
        )}
      </h2>
      <p className="mt-1 text-sm text-muted">
        Automatisch gefunden: Wo sieht eine Gruppe eine Partei deutlich anders als alle anderen? Zahlen in Klammern =
        Unterschied in Punkten.
      </p>

      {data.insights.length === 0 ? (
        <p className="mt-4 text-sm text-muted">
          Noch keine belastbaren Auffälligkeiten. Dafür braucht es pro Gruppe mindestens {data.minN} Antworten – und
          einen Unterschied, der kein Zufall sein kann.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {list.map((i) => {
            const p = partyById(i.party)!;
            return (
              <li key={`${i.dim}-${i.value}-${i.party}`}>
                <Link
                  href={`/vergleich?a_${i.dim}=${encodeURIComponent(i.value)}&b_rest=1&p=${i.party}${real ? "&echt=1" : ""}`}
                  className="group flex gap-3 rounded-xl border border-border p-3 text-sm transition hover:border-accent"
                >
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                  <span className="flex-1">
                    <Sentence i={i} />
                    <span className="mt-1 block text-xs text-muted">
                      {i.axes[0].nGroup.toLocaleString("de-DE")} vs. {i.axes[0].nRest.toLocaleString("de-DE")}{" "}
                      Bewertungen ·{" "}
                      <span className="text-accent group-hover:underline">im Vergleich ansehen →</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {data.insights.length > 5 && (
        <button className="mt-3 text-sm text-accent hover:underline" onClick={() => setAll(!all)}>
          {all ? "Weniger anzeigen" : `Alle ${data.insights.length} anzeigen`}
        </button>
      )}

      <details className="mt-4 text-xs text-muted">
        <summary className="cursor-pointer">Wie wird das berechnet?</summary>
        <p className="mt-2">
          Für jede Gruppe (z.B. „Frauen“, „Grünen-Wählende“) und jede Partei wird verglichen, wie die Gruppe die Partei
          im Schnitt einordnet – gegenüber allen anderen Teilnehmenden. Gezeigt wird ein Unterschied nur, wenn beide
          Seiten mindestens {data.minN} Bewertungen haben, er mindestens {fmt1(data.minDiff)} Punkte beträgt und
          statistisch signifikant ist (Welch-Test). Weil dabei {data.tests.toLocaleString("de-DE")} Vergleiche auf
          einmal laufen, ist die Hürde mit einer Bonferroni-Korrektur entsprechend hoch (p &lt;{" "}
          {data.alpha} / {data.tests.toLocaleString("de-DE")}). Die Wahrscheinlichkeit, dass hier auch nur ein
          reiner Zufallstreffer steht, liegt damit unter {Math.round(data.alpha * 100)} %. Die Teilnehmenden sind
          trotzdem keine repräsentative Stichprobe der Bevölkerung.{" "}
          <Link href="/methodik#auffaelligkeiten" className="text-accent underline">
            Mehr zur Methodik
          </Link>
        </p>
      </details>
    </section>
  );
}
