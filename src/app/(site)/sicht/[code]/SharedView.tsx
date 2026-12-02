"use client";

import { useState } from "react";
import Compass, { type CompassMarker } from "@/components/Compass";
import { partyById } from "@/config/parties";
import type { Point, View } from "@/lib/viewcode";

export default function SharedView({ view, crowd }: { view: View; crowd: Record<string, Point> }) {
  const canCompare = view.ratings.some((r) => crowd[r.party]);
  const [compareCrowd, setCompareCrowd] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const focus = hover?.replace(/__crowd$/, "") ?? null;

  const markers: CompassMarker[] = [];
  for (const r of view.ratings) {
    const p = partyById(r.party)!;
    const c = compareCrowd ? crowd[r.party] : undefined;
    const dimmed = !!focus && focus !== r.party;
    if (c) {
      markers.push({ id: `${r.party}__crowd`, label: p.short, color: p.color, ...c, dimmed });
      markers.push({ id: r.party, label: `${p.short} (geteilt)`, color: p.color, econ: r.econ, social: r.social, compareTo: c, dimmed });
    } else {
      markers.push({ id: r.party, label: p.short, color: p.color, econ: r.econ, social: r.social, dimmed });
    }
  }
  if (view.self) markers.push({ id: "__self", label: "Ich", color: "var(--accent)", ...view.self });

  return (
    <div className="card max-w-2xl">
      <Compass markers={markers} onHover={setHover} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>{view.self ? "„Ich“ = eigene Position der Person, die den Link geteilt hat." : ""}</span>
        {canCompare && (
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={compareCrowd}
              onChange={(e) => setCompareCrowd(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            Mit der Crowd vergleichen
          </label>
        )}
      </div>
      {compareCrowd && (
        <p className="mt-2 text-sm text-muted">● Durchschnitt aller Teilnehmenden · ○ geteilte Einordnung</p>
      )}
    </div>
  );
}
