import Link from "next/link";
import { getTotalSubmissionsCached } from "@/lib/results";
import { PARTIES } from "@/config/parties";
import { DEMO_UNTIL } from "@/lib/demo";
import { Progress } from "@/components/DemoBanner";

export const dynamic = "force-dynamic";

export default function Home() {
  const total = getTotalSubmissionsCached();
  return (
    <div className="py-10 sm:py-16">
      <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
        Wo steht die Partei – <span className="text-accent">deiner Meinung nach?</span>
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted">
        Kein Wahl-O-Mat, sondern das Gegenteil: Du ordnest {PARTIES.length} Parteien auf einem politischen Kompass ein.
        Am Ende siehst du, wie alle anderen sie sehen – und kannst filtern, wer wie denkt.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/umfrage" className="btn-primary px-7 py-3 text-base">Jetzt einordnen</Link>
        <Link href="/ergebnisse" className="btn-ghost px-7 py-3 text-base">Ergebnisse ansehen</Link>
      </div>
      {total < DEMO_UNTIL ? (
        <div className="mt-8 max-w-md">
          <Progress total={total} until={DEMO_UNTIL} />
          <p className="mt-1 text-sm text-muted">
            Die Seite ist neu – sei eine der ersten Personen! Bis dahin zeigen die Ergebnisse eine klar markierte
            Vorschau mit Beispieldaten. Dauert ca. 3 Minuten, anonym.
          </p>
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted">
          {total.toLocaleString("de-DE")} Teilnahmen bisher. Dauert ca. 3 Minuten, anonym.
        </p>
      )}

      <div className="mt-14 grid gap-4 sm:grid-cols-3">
        {[
          ["1", "Parteien einordnen", "Zwei Schieberegler pro Partei: wirtschaftlich links/rechts, gesellschaftlich progressiv/konservativ."],
          ["2", "Über dich", "Wo stehst du selbst? Dazu ein paar optionale Angaben wie Alter oder Bundesland."],
          ["3", "Vergleichen", "Sieh die gesammelte Wahrnehmung und filtere: Wie sehen Grünen-Wählende die FDP?"],
        ].map(([n, t, d]) => (
          <div key={n} className="card">
            <div className="text-sm font-bold text-accent">{n}</div>
            <div className="mt-1 font-semibold">{t}</div>
            <p className="mt-2 text-sm text-muted">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
