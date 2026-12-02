"use client";

import type { FilterKey, Filters } from "@/lib/filters";
import { DIM_OPTIONS } from "@/lib/labels";

// Reihenfolge wie in DIM_OPTIONS (Wahl und Selbstbild zuerst)
const FIELDS = (Object.keys(DIM_OPTIONS) as FilterKey[]).map((key) => ({ key, ...DIM_OPTIONS[key] }));

type Props = {
  filters: Filters;
  onChange: (f: Filters) => void;
  title?: React.ReactNode;
  /** schmaleres Raster, z.B. für zwei Filter nebeneinander */
  compact?: boolean;
  disabled?: boolean;
};

export default function FilterBar({ filters, onChange, title = "Filter: Wer hat geantwortet?", compact, disabled }: Props) {
  const active = Object.keys(filters).length;
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {active > 0 && !disabled && (
          <button className="text-sm text-accent hover:underline" onClick={() => onChange({})}>
            Zurücksetzen ({active})
          </button>
        )}
      </div>
      <div
        className={`grid grid-cols-2 gap-x-4 gap-y-3 ${compact ? "sm:grid-cols-3 lg:grid-cols-4" : "sm:grid-cols-4 lg:grid-cols-7"} ${disabled ? "pointer-events-none opacity-40" : ""}`}
      >
        {FIELDS.map((f) => (
          <label key={f.key} className="block min-w-0 text-xs">
            <span className="mb-1 block truncate font-medium text-muted" title={f.label}>
              {f.label}
            </span>
            <select
              className={`select ${filters[f.key] ? "border-accent" : ""}`}
              value={filters[f.key] ?? ""}
              onChange={(e) => {
                const next = { ...filters };
                if (e.target.value) next[f.key] = e.target.value;
                else delete next[f.key];
                onChange(next);
              }}
            >
              <option value="">alle</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </div>
  );
}
