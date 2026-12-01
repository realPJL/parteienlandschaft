"use client";

import { AXIS_MAX, AXIS_MIN } from "@/config/axes";

type Props = {
  label: string;
  min: string;
  max: string;
  minHint?: string;
  maxHint?: string;
  value: number;
  onChange: (v: number) => void;
  color?: string;
};

export default function Slider({ label, min, max, minHint, maxHint, value, onChange, color }: Props) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-muted">{label}</span>
      <input
        type="range"
        min={AXIS_MIN}
        max={AXIS_MAX}
        step={0.5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range w-full"
        style={{ accentColor: color }}
        aria-valuetext={`${value}`}
      />
      <span className="mt-1 flex justify-between gap-4 text-sm">
        <span>
          <b>{min}</b>
          {minHint && <span className="block text-xs text-muted">{minHint}</span>}
        </span>
        <span className="font-mono tabular-nums text-muted">{value > 0 ? `+${value}` : value}</span>
        <span className="text-right">
          <b>{max}</b>
          {maxHint && <span className="block text-xs text-muted">{maxHint}</span>}
        </span>
      </span>
    </label>
  );
}
