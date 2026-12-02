"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Compass, { type CompassMarker } from "@/components/Compass";
import FilterBar from "@/components/FilterBar";
import ExtraAxes from "@/components/ExtraAxes";
import DemoBanner, { REAL_PARAM } from "@/components/DemoBanner";
import { PARTIES, partyById } from "@/config/parties";
import { filtersFromParams, filtersToParams, type Filters, type PartyResult } from "@/lib/filters";
import { filtersLabel, fmt1 } from "@/lib/labels";
import { useResults } from "@/lib/useResults";

type Preset = { label: string; a: Filters; b: Filters };

const PRESETS: Preset[] = [
  { label: "Grünen- vs. AfD-Wählende", a: { last_vote: "gruene" }, b: { last_vote: "afd" } },
  { label: "Jung vs. Alt", a: { age_group: "18-24" }, b: { age_group: "65+" } },
  { label: "Stadt vs. Land", a: { area: "grossstadt" }, b: { area: "land" } },
  { label: "Frauen vs. Männer", a: { gender: "w" }, b: { gender: "m" } },
  { label: "Links vs. rechts (Selbstbild)", a: { quadrant: "lp" }, b: { quadrant: "rk" } },
  { label: "Politik-Nerds vs. Desinteressierte", a: { interest: "5" }, b: { interest: "1" } },
];

const sameFilters = (x: Filters, y: Filters) => filtersToParams(x).toString() === filtersToParams(y).toString();
const fmtPos = (r?: PartyResult) =>
  r && r.econ != null && r.social != null ? `${fmt1(r.econ)} / ${fmt1(r.social)}` : "–";

export default function Compare() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const hasParams = [...params.keys()].some((k) => k.startsWith("a_") || k.startsWith("b_"));
  const a = useMemo(() => (hasParams ? filtersFromParams(params, "a_") : PRESETS[0].a), [params, hasParams]);
  const b = useMemo(() => (hasParams ? filtersFromParams(params, "b_") : PRESETS[0].b), [params, hasParams]);
  const bRest = params.get("b_rest") === "1";
  const real = params.get(REAL_PARAM) === "1";
  const [hover, setHover] = useState<string | null>(null);
  const focus = hover ?? params.get("p");

  const A = useResults(a, false, real);
  // "alle anderen" = Komplement von A
  const B = useResults(bRest ? a : b, bRest, real);

  const labelA = filtersLabel(a);
  const labelB = bRest ? (Object.keys(a).length ? `Alle außer ${labelA}` : "Niemand") : filtersLabel(b);

  function update(next: { a?: Filters; b?: Filters; bRest?: boolean }) {
    const q = new URLSearchParams();
    filtersToParams(next.a ?? a, "a_", q);
    const rest = next.bRest ?? bRest;
    if (rest) q.set("b_rest", "1");
    else filtersToParams(next.b ?? b, "b_", q);
    // Ohne Parameter würde wieder das Standard-Preset greifen → Marker setzen
    if (![...q.keys()].length) q.set("a_", "");
    if (real) q.set(REAL_PARAM, "1");
    router.replace(`${pathname}?${q}`, { scroll: false });
  }

  const rows = useMemo(() => {
    if (!A.data || !B.data) return [];
    return PARTIES.map((p) => {
      const ra = A.data!.parties.find((x) => x.party === p.id);
      const rb = B.data!.parties.find((x) => x.party === p.id);
      const ok = ra?.econ != null && rb?.econ != null;
      const dist = ok ? Math.hypot(ra!.econ! - rb!.econ!, ra!.social! - rb!.social!) : null;
      return { p, ra, rb, dist };
    }).sort((x, y) => (y.dist ?? -1) - (x.dist ?? -1));
  }, [A.data, B.data]);

  const markers: CompassMarker[] = [];
  for (const { p, ra, rb } of rows) {
    const dimmed = !!focus && focus !== p.id;
    const posA = ra?.econ != null && ra.social != null ? { econ: ra.econ, social: ra.social } : null;
    const posB = rb?.econ != null && rb.social != null ? { econ: rb.econ, social: rb.social } : null;
    if (posA) markers.push({ id: p.id, label: p.short, color: p.color, ...posA, n: ra!.n, dimmed });
    if (posB)
      markers.push({
        id: `${p.id}__b`,
        label: `${p.short} (B)`,
        color: p.color,
        ...posB,
        n: rb!.n,
        dimmed,
        compareTo: posA ?? posB,
      });
  }

  const loading = A.loading || B.loading;

  return (
    <div className="space-y-6 py-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gruppen vergleichen</h1>
        <p className="mt-1 text-muted">Wie unterschiedlich sehen zwei Gruppen die Parteien?</p>
      </div>

      <DemoBanner mode={A.data?.mode} />

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((pr) => {
          const active = !bRest && sameFilters(pr.a, a) && sameFilters(pr.b, b);
          return (
            <button
              key={pr.label}
              onClick={() => update({ a: pr.a, b: pr.b, bRest: false })}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${active ? "border-accent bg-accent text-accent-fg" : "border-border hover:border-accent"}`}
            >
              {pr.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <FilterBar
          compact
          filters={a}
          onChange={(f) => update({ a: f })}
          title={
            <span className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-foreground" /> Gruppe A: {labelA}
            </span>
          }
        />
        <div className="space-y-2">
          <FilterBar
            compact
            disabled={bRest}
            filters={bRest ? {} : b}
            onChange={(f) => update({ b: f })}
            title={
              <span className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-full border-[3px] border-foreground" /> Gruppe B: {labelB}
              </span>
            }
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={bRest} onChange={(e) => update({ bRest: e.target.checked })} />
              Gruppe B = alle außer Gruppe A
            </label>
            {!bRest && (
              <button className="text-accent hover:underline" onClick={() => update({ a: b, b: a })}>
                A ⇄ B tauschen
              </button>
            )}
          </div>
        </div>
      </div>

      {(A.error || B.error) && <p className="text-sm text-red-600">Ergebnisse konnten nicht geladen werden.</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className={`card transition-opacity ${loading ? "opacity-60" : ""}`}>
          <Compass
            markers={markers}
            onHover={(id) => setHover(id?.replace(/__b$/, "") ?? null)}
            watermark={A.data?.mode?.demo ? "Beispieldaten" : undefined}
          />
          <p className="mt-3 text-sm text-muted">
            ● = {labelA} ({A.data?.total.toLocaleString("de-DE") ?? "…"} Teilnahmen) · ○ = {labelB} (
            {B.data?.total.toLocaleString("de-DE") ?? "…"}). Die Linie zeigt den Unterschied.
          </p>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="mb-2 grid grid-cols-[1fr_auto_auto_auto] gap-x-3 text-xs text-muted">
            <span>Partei</span>
            <span className="w-20 text-right">● A</span>
            <span className="w-20 text-right">○ B</span>
            <span className="w-10 text-right">Abst.</span>
          </div>
          <ul className="divide-y divide-border">
            {rows.map(({ p, ra, rb, dist }) => (
              <li
                key={p.id}
                onMouseEnter={() => setHover(p.id)}
                onMouseLeave={() => setHover(null)}
                className={`grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-3 py-2 text-sm ${dist == null ? "opacity-40" : ""} ${focus === p.id ? "font-semibold" : ""}`}
              >
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
                  {partyById(p.id)!.short}
                </span>
                <span className="w-20 text-right font-mono text-xs tabular-nums">{fmtPos(ra)}</span>
                <span className="w-20 text-right font-mono text-xs tabular-nums">{fmtPos(rb)}</span>
                <span className="w-10 text-right font-mono text-xs tabular-nums">{dist == null ? "–" : fmt1(dist)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">
            Werte: Wirtschaft / Gesellschaft. Parteien mit weniger als {A.data?.minN ?? 5} Antworten in einer Gruppe
            werden ausgeblendet.
          </p>
        </div>
      </div>

      <ExtraAxes
        data={A.data}
        compareTo={B.data}
        highlight={focus}
        onHover={setHover}
        title="Weitere Themen im Vergleich"
        legend={<>● = {labelA} · ○ = {labelB}. Die Linie zeigt den Unterschied.</>}
      />
    </div>
  );
}
