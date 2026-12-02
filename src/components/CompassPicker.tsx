"use client";

import { useRef } from "react";
import Compass, { compassPad, type CompassMarker } from "@/components/Compass";
import { AXES } from "@/config/axes";
import { stepValue, valueFromFraction } from "@/lib/picker";

type Draft = { econ: number | null; social: number | null };
type Point = { econ: number; social: number };

const SIZE = 500;
const fmt = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("de-DE");

/**
 * Einordnung per Tippen/Ziehen auf dem Kompass (setzt beide Achsen auf einmal).
 * Kein Startwert: Solange nichts gesetzt ist, gibt es keinen Punkt (Anker-Effekt vermeiden).
 */
export default function CompassPicker({
  value,
  onChange,
  label,
  color,
  others = [],
  name,
  prompt,
}: {
  value: Draft;
  onChange: (p: Point) => void;
  /** Beschriftung des Punkts, z.B. "SPD" oder "Du" */
  label: string;
  color: string;
  /** bereits eingeordnete Parteien, blass im Hintergrund */
  others?: CompassMarker[];
  /** für Screenreader, z.B. "Position der SPD" */
  name: string;
  /** Hinweis, solange nichts gesetzt ist */
  prompt: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const complete = value.econ !== null && value.social !== null;

  function fromPointer(e: React.PointerEvent) {
    const rect = ref.current!.getBoundingClientRect();
    // gleiche Geometrie wie im Compass: Rand "pad" (viewBox-Einheiten) um die eigentliche Fläche
    const pad = (compassPad() / SIZE) * rect.width;
    const inner = rect.width - 2 * pad;
    onChange({
      econ: valueFromFraction((e.clientX - rect.left - pad) / inner),
      social: valueFromFraction((e.clientY - rect.top - pad) / inner, true),
    });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 2 : 0.5;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (e.key in d) {
      e.preventDefault();
      const [dx, dy] = d[e.key];
      onChange({ econ: stepValue(value.econ, dx), social: stepValue(value.social, dy) });
    } else if ((e.key === "Enter" || e.key === " ") && !complete) {
      e.preventDefault();
      onChange({ econ: value.econ ?? 0, social: value.social ?? 0 });
    }
  }

  const markers: CompassMarker[] = [
    ...others.map((m) => ({ ...m, dimmed: true })),
    ...(complete ? [{ id: "__current", label, color, econ: value.econ!, social: value.social! }] : []),
  ];

  return (
    <div>
      <div
        ref={ref}
        role="group"
        tabIndex={0}
        aria-label={`${name}: Tippe in den Kompass oder nutze die Pfeiltasten (mit Umschalt in größeren Schritten).`}
        className="relative cursor-crosshair touch-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={onKeyDown}
      >
        <Compass markers={markers} size={SIZE} />
        {!complete && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full bg-background/90 px-4 py-2 text-sm font-medium shadow-sm">
              {prompt}
            </span>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {complete ? `Wirtschaft ${fmt(value.econ!)}, Gesellschaft ${fmt(value.social!)}` : "noch nicht gesetzt"}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted">
        <span>
          <b>← {AXES.econ.min}:</b> {AXES.econ.minHint}
        </span>
        <span className="text-right">
          <b>{AXES.econ.max} →:</b> {AXES.econ.maxHint}
        </span>
        <span>
          <b>↓ {AXES.social.min}:</b> {AXES.social.minHint}
        </span>
        <span className="text-right">
          <b>↑ {AXES.social.max}:</b> {AXES.social.maxHint}
        </span>
      </div>
      <p className="mt-2 text-center font-mono text-sm tabular-nums text-muted">
        {complete ? `Wirtschaft ${fmt(value.econ!)} · Gesellschaft ${fmt(value.social!)}` : " "}
      </p>
    </div>
  );
}
