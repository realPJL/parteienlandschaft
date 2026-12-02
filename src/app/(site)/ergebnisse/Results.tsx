"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Compass, { type CompassMarker } from "@/components/Compass";
import FilterBar from "@/components/FilterBar";
import { PARTIES, partyById } from "@/config/parties";
import { FILTER_KEYS, MINE_KEY, type Filters, type Mine, type ResultsResponse } from "@/lib/filters";
import MyResult from "@/components/MyResult";
import Insights from "@/components/Insights";
import ExtraAxes from "@/components/ExtraAxes";
import DemoBanner, { REAL_PARAM } from "@/components/DemoBanner";
import EmbedCode from "@/components/EmbedCode";


const fmt = (v: number | null) => (v == null ? "–" : (v > 0 ? "+" : "") + v.toFixed(1));

export default function Results() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const filters = useMemo(() => {
    const f: Filters = {};
    for (const k of FILTER_KEYS) {
      const v = params.get(k);
      if (v) f[k] = v;
    }
    return f;
  }, [params]);

  const [data, setData] = useState<ResultsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [showSpread, setShowSpread] = useState(true);
  const [showPoints, setShowPoints] = useState(false);
  const [showSelf, setShowSelf] = useState(false);
  const [showMine, setShowMine] = useState(params.get("mine") === "1");
  const [mine, setMine] = useState<Mine | null>(null);
  // Ungefilterte Ergebnisse für den persönlichen Vergleich (unabhängig von den Filtern)
  const [overall, setOverall] = useState<ResultsResponse | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MINE_KEY);
      if (raw) setMine(JSON.parse(raw));
    } catch {}
  }, []);

  const real = params.get(REAL_PARAM) === "1";
  const filterQuery = new URLSearchParams(filters as Record<string, string>).toString();
  const query = [filterQuery, real ? `${REAL_PARAM}=1` : ""].filter(Boolean).join("&");
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/results?${query}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: ResultsResponse) => {
        if (!cancelled) {
          setData(d);
          setError(false);
        }
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query]);

  useEffect(() => {
    if (!mine) return;
    // Persönliches Ergebnis immer gegen die ECHTEN Daten (nie gegen Beispieldaten)
    if (!filterQuery && data && data.mode && !data.mode.demo) {
      setOverall(data);
      return;
    }
    if (overall) return;
    fetch(`/api/results?${REAL_PARAM}=1`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setOverall)
      .catch(() => {});
  }, [mine, filterQuery, data, overall]);

  function setFilters(f: Filters) {
    const q = new URLSearchParams(f as Record<string, string>);
    if (showMine) q.set("mine", "1");
    if (real) q.set(REAL_PARAM, "1");
    router.replace(`${pathname}${q.size ? `?${q}` : ""}`, { scroll: false });
  }

  const markers: CompassMarker[] = useMemo(() => {
    if (!data) return [];
    const list: CompassMarker[] = [];
    for (const r of data.parties) {
      const p = partyById(r.party)!;
      if (r.econ == null || r.social == null || hidden.has(r.party)) continue;
      list.push({
        id: r.party,
        label: p.short,
        color: p.color,
        econ: r.econ,
        social: r.social,
        sdEcon: r.sdEcon,
        sdSocial: r.sdSocial,
        n: r.n,
        points: r.points,
      });
    }
    if (showSelf && data.self.econ != null && data.self.social != null) {
      list.push({
        id: "__self",
        label: "Ø Teilnehmende",
        color: "var(--foreground)",
        econ: data.self.econ,
        social: data.self.social,
        n: data.self.n,
        points: data.self.points,
      });
    }
    if (showMine && mine) {
      for (const r of mine.ratings) {
        const avg = list.find((m) => m.id === r.party);
        if (!avg) continue;
        list.push({
          id: `__mine_${r.party}`,
          label: `${avg.label} (deine Einordnung)`,
          color: avg.color,
          econ: r.econ,
          social: r.social,
          compareTo: { econ: avg.econ, social: avg.social },
        });
      }
      if (mine.self) {
        list.push({ id: "__mine_self", label: "Du", color: "var(--accent)", econ: mine.self.econ, social: mine.self.social });
      }
    }
    return list;
  }, [data, hidden, showSelf, showMine, mine]);

  // Hover auf Partei hebt auch deren "Meine"-Marker hervor
  const hoverId = hover?.replace(/^__mine_/, "") ?? null;
  const highlightMarkers = hoverId
    ? markers.map((m) => ({ ...m, dimmed: m.id !== hoverId && m.id !== `__mine_${hoverId}` }))
    : markers;

  const sorted = data ? [...data.parties].sort((a, b) => b.n - a.n) : [];

  return (
    <div className="space-y-6 py-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">So sehen alle die Parteien</h1>
        <p className="mt-1 text-muted">
          {data ? (
            <>
              {data.total.toLocaleString("de-DE")}{" "}
              {data.mode?.demo ? "erfundene Abgaben" : data.total === 1 ? "Teilnahme" : "Teilnahmen"}
              {data.filtered ? " mit diesen Filtern" : ""}.
            </>
          ) : (
            " "
          )}{" "}
          Punkte = Durchschnitt, gestrichelte Ellipse = Streuung (±1 Standardabweichung).
        </p>
      </div>

      <DemoBanner mode={data?.mode} />

      {mine && overall && <MyResult mine={mine} data={overall} />}

      <FilterBar filters={filters} onChange={setFilters} />

      {error && <p className="text-sm text-red-600">Ergebnisse konnten nicht geladen werden.</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className={`card relative transition-opacity ${loading ? "opacity-60" : ""}`}>
          {data && data.total === 0 ? (
            <div className="flex aspect-square flex-col items-center justify-center text-center text-muted">
              <p>Noch keine Daten{data.filtered ? " für diese Filter" : ""}.</p>
              <Link href="/umfrage" className="btn-primary mt-4">Selbst mitmachen</Link>
            </div>
          ) : (
            <Compass
              markers={highlightMarkers}
              showPoints={showPoints}
              showSpread={showSpread}
              onHover={setHover}
              watermark={data?.mode?.demo ? "Beispieldaten" : undefined}
            />
          )}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <Toggle checked={showSpread} onChange={setShowSpread} label="Streuung" />
            <Toggle checked={showPoints} onChange={setShowPoints} label="Einzelne Antworten" />
            <Toggle checked={showSelf} onChange={setShowSelf} label="Selbstverortung der Teilnehmenden" />
            {mine && <Toggle checked={showMine} onChange={setShowMine} label="Meine Einordnung" />}
          </div>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="mb-2 flex items-baseline justify-between text-xs text-muted">
            <span>Partei</span>
            <span>Wirtsch. / Gesell. · n</span>
          </div>
          <ul className="divide-y divide-border">
            {sorted.map((r) => {
              const p = partyById(r.party)!;
              const off = hidden.has(r.party);
              const empty = r.econ == null;
              return (
                <li key={r.party}>
                  <button
                    className={`flex w-full items-center gap-2 py-2 text-left text-sm ${off || empty ? "opacity-40" : ""} ${hoverId === r.party ? "font-semibold" : ""}`}
                    onMouseEnter={() => setHover(r.party)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() =>
                      setHidden((h) => {
                        const n = new Set(h);
                        if (n.has(r.party)) n.delete(r.party);
                        else n.add(r.party);
                        return n;
                      })
                    }
                    title={off ? "Einblenden" : "Ausblenden"}
                  >
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
                    <span className="flex-1">{p.short}</span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {r.hidden ? `< ${data!.minN} Antw.` : `${fmt(r.econ)} / ${fmt(r.social)} · ${r.n}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-muted">
            Klick blendet eine Partei aus. Mit Filter werden Parteien erst ab {data?.minN ?? 5} Antworten gezeigt.
          </p>
        </div>
      </div>

      <ExtraAxes
        data={data}
        mine={mine}
        showMine={showMine}
        hidden={hidden}
        highlight={hoverId}
        onHover={setHover}
        legend={
          <>
            ● Durchschnitt · Balken = Streuung (±1 Standardabweichung)
            {showMine && mine ? " · ◇ deine Einordnung" : ""}. Filter und ausgeblendete Parteien gelten auch hier.
          </>
        }
      />

      <Insights real={real} />

      <EmbedCode filters={filters} hidden={hidden} />

      <p className="text-center text-sm">
        <Link href={real ? `/vergleich?${REAL_PARAM}=1` : "/vergleich"} className="text-accent hover:underline">
          Zwei Gruppen direkt vergleichen →
        </Link>
      </p>

      {!mine && (
        <p className="text-center text-sm text-muted">
          Noch nicht mitgemacht? <Link href="/umfrage" className="text-accent hover:underline">Ordne die {PARTIES.length} Parteien selbst ein →</Link>
        </p>
      )}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[var(--accent)]" />
      {label}
    </label>
  );
}
