import type { Metadata } from "next";
import Link from "next/link";
import Prose from "@/components/Prose";
import { getLegal } from "@/lib/legal";
import { SITE } from "@/config/site";
import { UMAMI_URL, UMAMI_WEBSITE_ID } from "@/lib/analytics";
import StatsOptOut from "@/components/StatsOptOut";

export const metadata: Metadata = { title: "Datenschutz – Parteienlandschaft" };
export const dynamic = "force-dynamic";

export default function Page() {
  const l = getLegal();
  const stats = !!(UMAMI_URL && UMAMI_WEBSITE_ID);
  return (
    <Prose>
      <h1>Datenschutzerklärung</h1>

      <h2>Kurz gesagt</h2>
      <ul>
        {stats ? (
          <li>
            Keine Accounts, keine Cookies, keine Werbung, keine externen Dienste. Nur eine selbst gehostete,
            cookie-freie Besucherstatistik ohne personenbezogene Daten (siehe <a href="#statistik">unten</a>).
          </li>
        ) : (
          <li>Keine Accounts, keine Cookies, kein Tracking, keine Werbung, keine externen Dienste.</li>
        )}
        <li>Deine Antworten werden anonym gespeichert und nur als Statistik angezeigt.</li>
        <li>
          Der komplette Quellcode ist <a href={SITE.repo}>öffentlich einsehbar</a> – du kannst nachprüfen, was mit
          den Daten passiert.
        </li>
      </ul>

      <h2>Verantwortlicher</h2>
      <p>
        {l.name}, {l.street}, {l.city}
        <br />
        E-Mail: <a href={`mailto:${l.email}`}>{l.email}</a> (siehe auch <Link href="/impressum">Impressum</Link>)
      </p>

      <h2>Welche Daten werden gespeichert?</h2>
      <p>Wenn du die Umfrage abschickst, speichern wir:</p>
      <ul>
        <li>
          deine Einordnung der Parteien und – falls angegeben – deine eigene politische Position (inkl. der
          optionalen Zusatzthemen),
        </li>
        <li>
          deine freiwilligen Angaben (Altersgruppe, Bundesland, Wohnortgröße, Geschlecht, zuletzt gewählte Partei,
          Interesse an Politik),
        </li>
        <li>den Zeitpunkt der Abgabe,</li>
        <li>
          zur Erkennung von Spam und Manipulation: wie lange das Ausfüllen gedauert hat (gemessen über einen
          signierten Startzeitpunkt, der nur eine Uhrzeit enthält) und einen Fingerabdruck (Hash) deiner
          Einordnungen, um exakt gleiche Mehrfachabgaben zu erkennen. Beides enthält keine Angaben zu deiner Person,
        </li>
        <li>
          einen kryptografischen Hash deiner IP-Adresse (mit geheimem Salt, die IP selbst wird nicht gespeichert).
          Er dient nur dazu, Mehrfachabgaben zu begrenzen, und wird nach einer Stunde automatisch gelöscht.
        </li>
        <li>
          einen Hash eines zufälligen Einmal-Codes, mit dem du deine Abgabe direkt danach um die optionalen Fragen
          zu Klima, Europa und Migration ergänzen kannst. Der Code selbst existiert nur in deinem geöffneten
          Browser-Tab; der Hash wird nach der Ergänzung, spätestens nach einer Stunde, gelöscht.
        </li>
      </ul>
      <p>
        Deine Angabe zur zuletzt gewählten Partei und deine politische Einstellung sind besondere Kategorien
        personenbezogener Daten (Art. 9 DSGVO). Sie sind freiwillig, und die gespeicherten Datensätze lassen sich
        nach Löschung des IP-Hashes keiner Person mehr zuordnen. Rechtsgrundlage ist deine Einwilligung durch das
        Absenden (Art. 6 Abs. 1 lit. a, Art. 9 Abs. 2 lit. a DSGVO).
      </p>
      <p>
        Ergebnisse werden nur zusammengefasst angezeigt. Bei gefilterten Ansichten werden Gruppen mit weniger als 5
        Antworten ausgeblendet.
      </p>

      <h2>Server-Logs</h2>
      <p>
        Beim Aufruf der Seite verarbeitet der Webserver technisch notwendige Daten (IP-Adresse, Zeitpunkt,
        aufgerufene Seite, Browser-Kennung) in Log-Dateien, um den sicheren Betrieb zu gewährleisten (Art. 6 Abs. 1
        lit. f DSGVO). Diese Logs werden regelmäßig rotiert und gelöscht.
        {l.hoster && <> Die Seite wird bei {l.hoster} gehostet.</>}
      </p>

      <h2>Lokaler Speicher im Browser</h2>
      <p>
        Nach dem Absenden speichert die Seite deine eigenen Antworten im localStorage deines Browsers, damit du sie
        mit den Ergebnissen vergleichen kannst. Diese Daten verlassen deinen Browser nicht und lassen sich über die
        Browser-Einstellungen jederzeit löschen – es sei denn, du teilst sie selbst (siehe nächster Abschnitt).
      </p>

      <h2>Kompass teilen</h2>
      <p>
        Wenn du „Meinen Kompass teilen“ nutzt, werden deine Einordnungen der Parteien – und nur wenn du das ankreuzt
        auch deine eigene Position – in den Link selbst geschrieben. Dafür wird nichts zusätzlich auf dem Server
        gespeichert. Wer den Link hat, kann diese Einordnungen sehen; wie bei jedem Seitenaufruf kann der Link in den
        Server-Logs (siehe oben) auftauchen. Teile ihn also nur, wenn du das möchtest.
      </p>

      {stats && (
        <>
          <h2 id="statistik">Besucherstatistik (Umami)</h2>
          <p>
            Um zu verstehen, wie die Seite genutzt wird (z.B. wie viele die Umfrage beginnen und abschließen), nutzen
            wir <a href="https://umami.is">Umami</a>. Umami läuft auf unserem eigenen Server ({UMAMI_URL.replace(/^https?:\/\//, "")}),
            es werden keine Daten an Dritte übermittelt.
          </p>
          <ul>
            <li>Es werden keine Cookies gesetzt und nichts auf deinem Gerät gespeichert.</li>
            <li>
              Erfasst werden: aufgerufene Seite (ohne Parameter), Herkunftsseite, Browser, Betriebssystem, Gerätetyp,
              Bildschirmgröße, Sprache und Land (aus der IP-Adresse abgeleitet). Die IP-Adresse selbst wird nicht
              gespeichert; wiederkehrende Besuche werden nur über einen regelmäßig wechselnden, anonymen Hash erkannt.
            </li>
            <li>
              Dazu einzelne Ereignisse ohne Inhalte, z.B. „Umfrage abgeschickt“ (mit der Anzahl eingeordneter
              Parteien), „Kompass geteilt“. Deine Antworten, deine politische Position und deine Angaben zur Person
              werden <b>nie</b> an die Statistik übermittelt. Geteilte Kompass-Links werden vor dem Senden unkenntlich
              gemacht.
            </li>
            <li>Eingebettete Kompasse auf anderen Websites werden nicht erfasst.</li>
            <li>Rechtsgrundlage: berechtigtes Interesse an der Verbesserung der Seite (Art. 6 Abs. 1 lit. f DSGVO).</li>
          </ul>
          <StatsOptOut />
        </>
      )}

      <h2>Eingebetteter Kompass auf anderen Websites</h2>
      <p>
        Andere Websites können den Ergebnis-Kompass per iframe einbinden. Beim Anzeigen lädt dein Browser ihn von
        diesem Server; dabei fallen nur die oben beschriebenen Server-Logs an. Es werden keine Cookies gesetzt und
        keine Daten an die einbindende Seite übermittelt.
      </p>

      <h2>Schriftarten</h2>
      <p>Schriftarten werden von diesem Server ausgeliefert, es werden keine Verbindungen zu Google o. Ä. aufgebaut.</p>

      <h2>Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit
        und Widerruf deiner Einwilligung sowie das Recht auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Da
        die Antworten anonym gespeichert werden, können wir einzelne Datensätze allerdings in der Regel nicht dir
        zuordnen.
      </p>
    </Prose>
  );
}
