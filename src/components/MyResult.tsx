"use client";

import { useState } from "react";
import Link from "next/link";
import { partyById } from "@/config/parties";
import { AXES } from "@/config/axes";
import { compare, describe, verdict, MIN_COMPARE_N, TENDENCY_THRESHOLD } from "@/lib/compare";
import type { Mine, ResultsResponse } from "@/lib/filters";
import { shareLink, type ShareResult } from "@/lib/share";
import { encodeView } from "@/lib/viewcode";
import { track } from "@/lib/track";

const f1 = (v: number) => v.toLocaleString("de-DE", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export default function MyResult({ mine, data }: { mine: Mine; data: ResultsResponse }) {
  const [shared, setShared] = useState<ShareResult | null>(null);
  const c = compare(mine, data);

  if (!c) {
    return (
      <div className="card">
        <h2 className="text-lg font-semibold">Dein Ergebnis</h2>
        <p className="mt-1 text-sm text-muted">
          Sobald pro Partei mindestens {MIN_COMPARE_N} Antworten da sind, siehst du hier, wie deine Einordnung im
          Vergleich zur Crowd abschneidet. Schau später nochmal vorbei!
        </p>
        <ShareView mine={mine} primary />
      </div>
    );
  }

  const worst = c.diffs[0];
  const best = c.diffs[c.diffs.length - 1];
  const bias = describe(c.meanD, TENDENCY_THRESHOLD);
  const hasExtra = c.axesUsed.some((a) => a !== "econ" && a !== "social");
  const closest = c.closestToSelf ? partyById(c.closestToSelf.party) : null;

  async function share() {
    // Eigene Seite mit Vorschaubild ("78 % Übereinstimmung") für Social Media
    const url = `${window.location.origin}/teilen/${c!.match}`;
    const text = `Ich stimme bei der Parteienlandschaft zu ${c!.match} % mit der Crowd überein. Wo würdest du die Parteien einordnen?`;
    const result = await shareLink(text, url);
    setShared(result);
    if (result === "shared" || result === "copied") track("Teilen: Ergebnis");
  }

  return (
    <div className="card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
            Dein Ergebnis
            {hasExtra && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-fg">verschärft</span>
            )}
          </h2>
          <p className="mt-1 text-sm text-muted">{verdict(c.match)}</p>
        </div>
        <div className="text-right">
          <div className="text-4xl font-bold tabular-nums text-accent">{c.match} %</div>
          <div className="text-xs text-muted">Übereinstimmung mit der Crowd</div>
        </div>
      </div>

      <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <Fact color={partyById(worst.party)?.color} title="Größte Abweichung">
          <b>{worst.short}</b>: Du liegst {f1(worst.dist)} Punkte vom Durchschnitt entfernt
          {describe(worst.d) && <> und siehst sie {describe(worst.d)}</>}.
        </Fact>
        {c.diffs.length > 1 && (
          <Fact color={partyById(best.party)?.color} title="Volltreffer">
            <b>{best.short}</b>: Nur {f1(best.dist)} Punkte neben der Crowd.
          </Fact>
        )}
        <Fact title="Deine Tendenz">
          {bias ? (
            <>
              Du ordnest Parteien im Schnitt <b>{bias}</b> ein als die anderen.
            </>
          ) : (
            <>Keine systematische Verschiebung – du liegst mal links, mal rechts von der Crowd.</>
          )}
        </Fact>
        {closest && c.closestToSelf && (
          <Fact color={closest.color} title="Dir am nächsten">
            <b>{closest.short}</b>: Nach Einschätzung der Crowd steht dir diese Partei am nächsten (Abstand{" "}
            {f1(c.closestToSelf.dist)}).
          </Fact>
        )}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={share}>Ergebnis teilen</button>
        {shared === "copied" && <span className="text-sm text-muted">In die Zwischenablage kopiert!</span>}
        {shared === "error" && <span className="text-sm text-red-600">Teilen hat nicht geklappt.</span>}
        <ShareView mine={mine} />
        <span className="w-full text-xs text-muted">
          Verglichen über {c.diffs.length} {c.diffs.length === 1 ? "Partei" : "Parteien"} und {c.axesUsed.length}{" "}
          Themen ({c.axesUsed.map((a) => AXES[a].label).join(", ")}), ohne Filter.{" "}
          <Link href="/methodik#ergebnis" className="underline">
            Wie wird das berechnet?
          </Link>
        </span>
      </div>
    </div>
  );
}

function Fact({ title, color, children }: { title: string; color?: string; children: React.ReactNode }) {
  return (
    <li className="rounded-xl border border-border p-3">
      <div className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
        {color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />}
        {title}
      </div>
      {children}
    </li>
  );
}

/** Eigenen Kompass teilen – funktioniert auch ohne Crowd-Daten */
function ShareView({ mine, primary = false }: { mine: Mine; primary?: boolean }) {
  const [withSelf, setWithSelf] = useState(false);
  const [state, setState] = useState<ShareResult | null>(null);

  async function share() {
    const url = `${window.location.origin}/sicht/${encodeView(mine, withSelf)}`;
    const result = await shareLink("So sehe ich die Parteien – wie siehst du das?", url);
    setState(result);
    if (result === "shared" || result === "copied") track("Teilen: Kompass", { mitPosition: withSelf });
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${primary ? "mt-4" : ""}`}>
      <button className={primary ? "btn-primary" : "btn-ghost"} onClick={share}>
        Meinen Kompass teilen
      </button>
      {mine.self && (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={withSelf}
            onChange={(e) => setWithSelf(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          eigene Position mit teilen
        </label>
      )}
      {state === "copied" && <span className="text-sm text-muted">Link kopiert!</span>}
      {state === "error" && <span className="text-sm text-red-600">Teilen hat nicht geklappt.</span>}
    </div>
  );
}
