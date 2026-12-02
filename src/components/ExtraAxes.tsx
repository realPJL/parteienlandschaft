"use client";

import { useState } from "react";
import { AXES, EXTRA_AXES, type ExtraAxis } from "@/config/axes";
import { PARTIES } from "@/config/parties";
import type { Mine, ResultsResponse } from "@/lib/filters";
import AxisChart, { type AxisRow } from "./AxisChart";

type Props = {
  /** Hauptdaten (Durchschnitt bzw. Gruppe A) */
  data: ResultsResponse | null;
  /** optional: Gruppe B zum Vergleich */
  compareTo?: ResultsResponse | null;
  mine?: Mine | null;
  showMine?: boolean;
  hidden?: Set<string>;
  highlight?: string | null;
  onHover?: (id: string | null) => void;
  title?: string;
  legend?: React.ReactNode;
};

/** Zusatzthemen (Klima, Europa, Migration) als Tabs mit je einem eindimensionalen Diagramm */
export default function ExtraAxes({ data, compareTo, mine, showMine, hidden, highlight, onHover, title, legend }: Props) {
  const [axis, setAxis] = useState<ExtraAxis>(EXTRA_AXES[0]);
  if (!data) return null;

  const rows: AxisRow[] = PARTIES.filter((p) => !hidden?.has(p.id)).map((p) => {
    const a = data.parties.find((x) => x.party === p.id)?.extra[axis];
    const b = compareTo?.parties.find((x) => x.party === p.id)?.extra[axis];
    const m = showMine ? mine?.ratings.find((r) => r.party === p.id)?.[axis] : null;
    return { id: p.id, label: p.short, color: p.color, a, b: compareTo ? b : undefined, mine: m ?? null };
  });

  return (
    <section className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{title ?? "Weitere Themen"}</h2>
        <span className="text-xs text-muted">
          optional beantwortet von {data.extended.toLocaleString("de-DE")}
          {compareTo ? ` bzw. ${compareTo.extended.toLocaleString("de-DE")}` : ""} Teilnehmenden
        </span>
      </div>
      <div className="mt-3 mb-5 flex flex-wrap gap-2" role="tablist">
        {EXTRA_AXES.map((a) => (
          <button
            key={a}
            role="tab"
            aria-selected={axis === a}
            onClick={() => setAxis(a)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${axis === a ? "border-accent bg-accent text-accent-fg" : "border-border hover:border-accent"}`}
          >
            {AXES[a].label}
          </button>
        ))}
      </div>
      <AxisChart axis={axis} rows={rows} highlight={highlight} onHover={onHover} showSpread={!compareTo} />
      {legend && <p className="mt-4 text-xs text-muted">{legend}</p>}
    </section>
  );
}
