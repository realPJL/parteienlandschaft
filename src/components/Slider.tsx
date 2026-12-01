"use client";

import { AXIS_MAX, AXIS_MIN } from "@/config/axes";

type Props = {
  label: string;
  min: string;
  max: string;
  minHint?: string;
  maxHint?: string;
  /** null = noch nicht gesetzt (kein Startwert, um Anker-Effekte zu vermeiden) */
  value: number | null;
  onChange: (v: number) => void;
  color?: string;
};

export default function Slider({ label, min, max, minHint, maxHint, value, onChange, color }: Props) {
  const unset = value === null;
  // Auch ein Klick genau auf die Mitte (ohne Wertänderung) soll als Antwort zählen.
  const commit = (e: { currentTarget: HTMLInputElement }) => onChange(Number(e.currentTarget.value));

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-muted">{label}</span>
      <input
        type="range"
        min={AXIS_MIN}
        max={AXIS_MAX}
        step={0.5}
        value={value ?? 0}
        onChange={commit}
        onPointerUp={commit}
        onKeyUp={(e) => {
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", " ", "Enter"].includes(e.key)) commit(e);
        }}
        className={`range w-full ${unset ? "range-unset" : ""}`}
        style={{ accentColor: color }}
        aria-valuetext={unset ? "noch nicht gesetzt" : `${value}`}
      />
      <span className="mt-1 flex justify-between gap-4 text-sm">
        <span>
          <b>{min}</b>
          {minHint && <span className="block text-xs text-muted">{minHint}</span>}
        </span>
        <span className={`font-mono tabular-nums ${unset ? "text-xs text-accent" : "text-muted"}`}>
          {unset ? "antippen" : value > 0 ? `+${value}` : value}
        </span>
        <span className="text-right">
          <b>{max}</b>
          {maxHint && <span className="block text-xs text-muted">{maxHint}</span>}
        </span>
      </span>
    </label>
  );
}
