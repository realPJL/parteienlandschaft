"use client";

import { AGE_GROUPS, AREAS, GENDERS, INTEREST, QUADRANTS, STATES, VOTES, type Option } from "@/config/profile";
import type { FilterKey, Filters } from "@/lib/filters";

const FIELDS: { key: FilterKey; label: string; options: Option[] }[] = [
  { key: "last_vote", label: "Gewählt", options: VOTES },
  { key: "quadrant", label: "Selbsteinschätzung", options: QUADRANTS },
  { key: "age_group", label: "Alter", options: AGE_GROUPS },
  { key: "state", label: "Bundesland", options: STATES },
  { key: "area", label: "Wohnort", options: AREAS },
  { key: "gender", label: "Geschlecht", options: GENDERS },
  { key: "interest", label: "Politik-Interesse", options: INTEREST },
];

export default function FilterBar({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const active = Object.keys(filters).length;
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Filter: Wer hat geantwortet?</h2>
        {active > 0 && (
          <button className="text-sm text-accent hover:underline" onClick={() => onChange({})}>
            Zurücksetzen ({active})
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {FIELDS.map((f) => (
          <label key={f.key} className="block text-xs">
            <span className="mb-1 block font-medium text-muted">{f.label}</span>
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
