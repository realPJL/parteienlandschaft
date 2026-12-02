import type { Metadata } from "next";
import Prose from "@/components/Prose";
import { getLegal } from "@/lib/legal";

export const metadata: Metadata = { title: "Impressum – Parteienlandschaft" };
export const dynamic = "force-dynamic";

export default function Page() {
  const l = getLegal();
  return (
    <Prose>
      <h1>Impressum</h1>
      {!l.complete && (
        <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          Impressumsangaben sind noch nicht vollständig konfiguriert (LEGAL_* in der .env).
        </p>
      )}
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        {l.name}
        <br />
        {l.street}
        <br />
        {l.city}
      </p>
      <h2>Kontakt</h2>
      <p>
        E-Mail: <a href={`mailto:${l.email}`}>{l.email}</a>
      </p>
      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>
        {l.name}, Anschrift wie oben.
      </p>
      <h2>Hinweis</h2>
      <p>
        Parteienlandschaft ist ein privates, nicht-kommerzielles Hobbyprojekt ohne Verbindung zu einer Partei.
        Die Ergebnisse geben ausschließlich die Einschätzungen der Teilnehmenden wieder und sind nicht repräsentativ.
      </p>
    </Prose>
  );
}
