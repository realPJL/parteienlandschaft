"use client";

import { AXES, AXIS_MAX, AXIS_MIN, type AxisKey } from "@/config/axes";
import { fmt1 } from "@/lib/labels";

export type AxisRow = {
  id: string;
  label: string;
  color: string;
  /** Hauptwert (Durchschnitt bzw. Gruppe A) */
  a?: { mean: number; sd?: number; n: number } | null;
  /** Vergleichswert (Gruppe B) – als Ring, mit Linie zu a */
  b?: { mean: number; n: number } | null;
  /** eigene Einordnung – als kleiner Ring, mit Linie zu a */
  mine?: number | null;
};

type Props = {
  axis: AxisKey;
  rows: AxisRow[];
  showSpread?: boolean;
  highlight?: string | null;
  onHover?: (id: string | null) => void;
};

const pct = (v: number) => `${((v - AXIS_MIN) / (AXIS_MAX - AXIS_MIN)) * 100}%`;
const clampPct = (v: number) => pct(Math.max(AXIS_MIN, Math.min(AXIS_MAX, v)));

function Segment({ from, to, color, dashed }: { from: number; to: number; color: string; dashed?: boolean }) {
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  return (
    <span
      className="absolute top-1/2 h-0 -translate-y-1/2"
      style={{
        left: pct(lo),
        width: `calc(${pct(hi)} - ${pct(lo)})`,
        borderTop: `2px ${dashed ? "dashed" : "solid"} ${color}`,
        opacity: 0.7,
      }}
    />
  );
}

export default function AxisChart({ axis, rows, showSpread = true, highlight, onHover }: Props) {
  const ax = AXES[axis];
  const visible = rows
    .filter((r) => r.a || r.b)
    .sort((x, y) => (x.a?.mean ?? x.b?.mean ?? 0) - (y.a?.mean ?? y.b?.mean ?? 0));

  return (
    <div>
      <div className="mb-3 grid grid-cols-[5.5rem_1fr] gap-x-3 text-xs sm:grid-cols-[7rem_1fr]">
        <span />
        <div className="flex justify-between gap-4">
          <span>
            <b className="text-foreground">← {ax.min}</b>
            <span className="block text-muted">{ax.minHint}</span>
          </span>
          <span className="text-right">
            <b className="text-foreground">{ax.max} →</b>
            <span className="block text-muted">{ax.maxHint}</span>
          </span>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Noch keine (ausreichenden) Antworten zu diesem Thema.</p>
      ) : (
        <ul className="space-y-1">
          {visible.map((r) => {
            const faded = highlight != null && highlight !== r.id;
            const title = [
              r.a && `Ø ${fmt1(r.a.mean)} (n=${r.a.n})`,
              r.b && `B: ${fmt1(r.b.mean)} (n=${r.b.n})`,
              r.mine != null && `du: ${fmt1(r.mine)}`,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li
                key={r.id}
                className="grid grid-cols-[5.5rem_1fr] items-center gap-x-3 transition-opacity sm:grid-cols-[7rem_1fr]"
                style={{ opacity: faded ? 0.25 : 1 }}
                onMouseEnter={() => onHover?.(r.id)}
                onMouseLeave={() => onHover?.(null)}
                title={`${r.label}: ${title}`}
              >
                <span className="truncate text-sm font-medium">{r.label}</span>
                <div className="relative h-7">
                  {/* Spur + Mitte */}
                  <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-grid" />
                  <span className="absolute top-1 bottom-1 w-px bg-axis" style={{ left: pct(0) }} />
                  {/* Streuung */}
                  {showSpread && r.a?.sd != null && (
                    <span
                      className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full"
                      style={{
                        left: clampPct(r.a.mean - r.a.sd),
                        width: `calc(${clampPct(r.a.mean + r.a.sd)} - ${clampPct(r.a.mean - r.a.sd)})`,
                        background: r.color,
                        opacity: 0.18,
                      }}
                    />
                  )}
                  {r.a && r.b && <Segment from={r.a.mean} to={r.b.mean} color={r.color} />}
                  {r.a && r.mine != null && <Segment from={r.a.mean} to={r.mine} color={r.color} dashed />}
                  {r.b && (
                    <span
                      className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-background"
                      style={{ left: pct(r.b.mean), borderColor: r.color }}
                    />
                  )}
                  {r.mine != null && (
                    <span
                      className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 bg-background"
                      style={{ left: pct(r.mine), borderColor: r.color }}
                    />
                  )}
                  {r.a && (
                    <span
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background"
                      style={{ left: pct(r.a.mean), background: r.color }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
