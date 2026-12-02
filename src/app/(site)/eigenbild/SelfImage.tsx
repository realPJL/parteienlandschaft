"use client";

import { useState } from "react";
import Link from "next/link";
import Compass, { type CompassMarker } from "@/components/Compass";
import { partyById } from "@/config/parties";
import { directionWord, fmt1 } from "@/lib/labels";
import type { DataMode, SelfImageParty, SelfImageResponse } from "@/lib/filters";
import DemoBanner from "@/components/DemoBanner";

const pos = (m: SelfImageParty["own"]) =>
  m.econ && m.social ? { econ: m.econ.mean, social: m.social.mean } : null;

const signed = (v: number) => (v < 0 ? `−${fmt1(-v)}` : `+${fmt1(v)}`);

export default function SelfImage({ data, mode }: { data: SelfImageResponse; mode: DataMode }) {
  const [hover, setHover] = useState<string | null>(null);
  const focus = hover?.replace(/__own$/, "") ?? null;

  const shown = data.parties
    .map((r) => {
      const own = pos(r.own);
      const rest = pos(r.rest);
      const dist = own && rest ? Math.hypot(own.econ - rest.econ, own.social - rest.social) : null;
      return { r, own, rest, dist };
    })
    .filter((x) => x.dist != null)
    .sort((a, b) => b.dist! - a.dist!);
  const missing = data.parties.filter((r) => !shown.some((s) => s.r.party === r.party));

  const markers: CompassMarker[] = [];
  for (const { r, own, rest } of shown) {
    const p = partyById(r.party)!;
    const dimmed = !!focus && focus !== r.party;
    markers.push({ id: r.party, label: p.short, color: p.color, ...rest!, n: r.rest.econ!.n, dimmed });
    markers.push({
      id: `${r.party}__own`,
      label: `${p.short} (Eigenbild)`,
      color: p.color,
      ...own!,
      n: r.own.econ!.n,
      compareTo: rest!,
      dimmed,
    });
  }

  // Zusammenfassung: näher an sich selbst? näher an der Mitte?
  const withVoters = shown.filter((x) => x.r.toVoters);
  const closerToSelf = withVoters.filter((x) => x.r.toVoters!.own < x.r.toVoters!.rest).length;
  const closerToCenter = shown.filter(
    (x) => Math.hypot(x.own!.econ, x.own!.social) < Math.hypot(x.rest!.econ, x.rest!.social)
  ).length;

  return (
    <div className="space-y-6 py-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Eigenbild und Fremdbild</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Sehen die Wählenden einer Partei sie anders als alle anderen? <b>Eigenbild</b> = Einordnung durch die
          Teilnehmenden, die die Partei zuletzt gewählt haben. <b>Fremdbild</b> = Einordnung durch alle anderen.
        </p>
      </div>

      <DemoBanner mode={mode} />

      {shown.length === 0 ? (
        <div className="card text-center text-muted">
          <p>
            Noch zu wenige Daten. Für jede Partei braucht es mindestens {data.minN} Teilnehmende, die sie gewählt
            haben.
          </p>
          <Link href="/umfrage" className="btn-primary mt-4 inline-block">Selbst mitmachen</Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Stat
              value={`${closerToCenter} von ${shown.length}`}
              text="Parteien werden von ihren eigenen Wählenden näher an der Mitte gesehen als von allen anderen."
            />
            {withVoters.length > 0 && (
              <Stat
                value={`${closerToSelf} von ${withVoters.length}`}
                text="Parteien werden von ihren eigenen Wählenden näher an deren eigener Position (Selbsteinschätzung) gesehen als von allen anderen."
              />
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="card">
              <Compass
                markers={markers}
                onHover={setHover}
                highlight={null}
                watermark={mode.demo ? "Beispieldaten" : undefined}
              />
              <p className="mt-3 text-sm text-muted">
                ● Fremdbild (alle anderen) · ○ Eigenbild (eigene Wählende), verbunden durch eine Linie. Je länger die
                Linie, desto größer der Unterschied.
              </p>
            </div>

            <ul className="card space-y-1 p-3 sm:p-4">
              {shown.map(({ r, dist }) => (
                <PartyRow
                  key={r.party}
                  r={r}
                  dist={dist!}
                  data={data}
                  real={!mode.demo}
                  active={focus === r.party}
                  onHover={setHover}
                />
              ))}
            </ul>
          </div>

          {missing.length > 0 && (
            <p className="text-sm text-muted">
              Noch zu wenige Wählende (unter {data.minN}):{" "}
              {missing.map((r) => partyById(r.party)!.short).join(", ")}.
            </p>
          )}
        </>
      )}

      <details className="text-sm text-muted">
        <summary className="cursor-pointer">Wie wird das berechnet?</summary>
        <p className="mt-2 max-w-2xl">
          „Wählende“ heißt: hat bei der letzten Wahl diese Partei angegeben. Eigen- und Fremdbild werden gezeigt, sobald
          mindestens {data.minN} Wählende die Partei eingeordnet haben. Als <b>deutlicher Unterschied</b> gilt ein
          Unterschied erst, wenn beide Seiten mindestens {data.testMinN} Bewertungen haben, er mindestens{" "}
          {fmt1(data.minDiff)} Punkte beträgt und statistisch signifikant ist (Welch-Test, Bonferroni-korrigiert über
          alle {data.tests.toLocaleString("de-DE")} Vergleiche dieser Seite).{" "}
          <Link href="/methodik#eigenbild" className="text-accent underline">
            Mehr zur Methodik
          </Link>
        </p>
      </details>
    </div>
  );
}

function Stat({ value, text }: { value: string; text: string }) {
  return (
    <div className="card">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

function PartyRow({
  r,
  dist,
  data,
  active,
  onHover,
  real,
}: {
  r: SelfImageParty;
  dist: number;
  data: SelfImageResponse;
  active: boolean;
  onHover: (id: string | null) => void;
  real: boolean;
}) {
  const p = partyById(r.party)!;
  const sig = r.axes.filter((d) => d.significant).slice(0, 2);
  const tested = r.axes.length > 0;

  return (
    <li>
      <Link
        href={`/vergleich?a_last_vote=${r.party}&b_rest=1&p=${r.party}${real ? "&echt=1" : ""}`}
        className={`block rounded-xl border p-3 text-sm transition hover:border-accent ${active ? "border-accent" : "border-transparent"}`}
        onMouseEnter={() => onHover(r.party)}
        onMouseLeave={() => onHover(null)}
      >
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
          <b className="flex-1">{p.short}</b>
          <span className="font-mono text-xs tabular-nums text-muted">Abstand {fmt1(dist)}</span>
        </div>
        <p className="mt-1">
          {sig.length > 0 ? (
            <>
              {p.voters} sehen {p.acc}{" "}
              {sig.map((d) => `${directionWord(d.axis, d.group, d.rest)} (${fmt1(Math.abs(d.diff))})`).join(" und ")} als
              alle anderen.
            </>
          ) : tested ? (
            <span className="text-muted">Kein deutlicher Unterschied zwischen Eigen- und Fremdbild.</span>
          ) : (
            <span className="text-muted">
              Für einen Test noch zu wenige Wählende ({r.nOwn} von {data.testMinN}).
            </span>
          )}
        </p>
        <p className="mt-1 font-mono text-xs tabular-nums text-muted">
          Eigenbild {signed(r.own.econ!.mean)} / {signed(r.own.social!.mean)} · Fremdbild {signed(r.rest.econ!.mean)} /{" "}
          {signed(r.rest.social!.mean)} · {r.nOwn} Wählende
        </p>
      </Link>
    </li>
  );
}
